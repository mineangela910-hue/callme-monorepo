import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX,
  Pause, Play, ArrowRightLeft, Clock, User, MessageSquare,
  PhoneIncoming, Wifi, WifiOff,
} from 'lucide-react';
import Header from '../../components/layout/Header';
import { sipService, SipStatus, CallSession, CallState } from '../../services/sipService';
import { useSocketStore } from '../../store/socketStore';

type AgentState = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL';

const SIP_WS_SERVER = import.meta.env.VITE_SIP_WS_SERVER || 'wss://pbx.callme.cloud:7443';
const SIP_DOMAIN = import.meta.env.VITE_SIP_DOMAIN || 'callme.cloud';

export default function AgentSoftphone() {
  const [agentStatus, setAgentStatus] = useState<AgentState>('AVAILABLE');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOff, setIsSpeakerOff] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [dialNumber, setDialNumber] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [sipStatus, setSipStatus] = useState<SipStatus>('DISCONNECTED');
  const [currentCall, setCurrentCall] = useState<CallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<CallSession | null>(null);
  const [transcription, setTranscription] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [sipError, setSipError] = useState<string | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const socket = useSocketStore(s => s.socket);

  // SIP event handlers
  useEffect(() => {
    const handleStatusChange = (status: unknown) => {
      setSipStatus(status as SipStatus);
      if (status === 'ERROR') {
        setSipError('Connexion SIP echouee');
      } else {
        setSipError(null);
      }
    };

    const handleCallStateChange = (call: unknown) => {
      const c = call as CallSession;
      setCurrentCall(c);
      setCallDuration(c.duration);

      if (c.state === 'IN_PROGRESS') {
        setAgentStatus('ON_CALL');
        // Attach remote audio stream
        if (c.remoteStream && remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = c.remoteStream;
          remoteAudioRef.current.play().catch(() => {});
        }
      }
    };

    const handleIncomingCall = (call: unknown) => {
      setIncomingCall(call as CallSession);
    };

    const handleCallEnded = () => {
      setAgentStatus('AFTER_CALL');
      setCurrentCall(null);
      setIncomingCall(null);
      setIsOnHold(false);
      setIsMuted(false);
      setCallDuration(0);
    };

    const handleError = (data: unknown) => {
      const err = data as { message: string };
      setSipError(err.message);
      setTimeout(() => setSipError(null), 5000);
    };

    sipService.on('statusChange', handleStatusChange);
    sipService.on('callStateChange', handleCallStateChange);
    sipService.on('incomingCall', handleIncomingCall);
    sipService.on('callEnded', handleCallEnded);
    sipService.on('error', handleError);

    return () => {
      sipService.off('statusChange', handleStatusChange);
      sipService.off('callStateChange', handleCallStateChange);
      sipService.off('incomingCall', handleIncomingCall);
      sipService.off('callEnded', handleCallEnded);
      sipService.off('error', handleError);
    };
  }, []);

  // Socket.IO real-time events for transcription and AI suggestions
  useEffect(() => {
    if (!socket) return;

    const handleTranscription = (data: { text: string }) => {
      setTranscription(prev => [...prev, data.text].slice(-20));
    };

    const handleSuggestion = (data: { suggestion: string }) => {
      setSuggestions(prev => [data.suggestion, ...prev].slice(0, 5));
    };

    socket.on('ai:transcription', handleTranscription);
    socket.on('ai:suggestion', handleSuggestion);

    return () => {
      socket.off('ai:transcription', handleTranscription);
      socket.off('ai:suggestion', handleSuggestion);
    };
  }, [socket]);

  const connectSip = useCallback(async () => {
    await sipService.connect({
      wsServer: SIP_WS_SERVER,
      sipDomain: SIP_DOMAIN,
      extension: '1001', // Would come from user profile
      password: '',       // Would come from SIP credentials
      displayName: 'Agent CallMe',
    });
  }, []);

  const disconnectSip = useCallback(() => {
    sipService.disconnect();
  }, []);

  const handleDial = useCallback(async () => {
    if (!dialNumber) return;

    if (sipStatus === 'REGISTERED') {
      // Real SIP call via WebRTC
      await sipService.dial(dialNumber);
    } else {
      // Fallback: notify backend via API to originate via FreeSWITCH
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/v1/telephony/originate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              destination: dialNumber,
              callerId: '0033100000000',
              agentExtension: '1001',
            }),
          },
        );
        if (response.ok) {
          setAgentStatus('ON_CALL');
          setCallDuration(0);
          socket?.emit('call:started', { callId: `call-${Date.now()}`, leadId: undefined });
        }
      } catch {
        setSipError('Echec de l\'appel');
      }
    }
  }, [dialNumber, sipStatus, socket]);

  const handleHangup = useCallback(() => {
    if (sipStatus === 'REGISTERED' && currentCall) {
      sipService.hangup();
    } else {
      setAgentStatus('AFTER_CALL');
      socket?.emit('call:ended', { callId: `call-${Date.now()}`, duration: callDuration });
    }
    setDialNumber('');
    setCallDuration(0);
  }, [sipStatus, currentCall, callDuration, socket]);

  const handleAnswer = useCallback(async () => {
    await sipService.answerCall();
    setIncomingCall(null);
  }, []);

  const handleToggleMute = useCallback(() => {
    if (sipStatus === 'REGISTERED') {
      const muted = sipService.toggleMute();
      setIsMuted(muted);
    } else {
      setIsMuted(prev => !prev);
    }
  }, [sipStatus]);

  const handleToggleHold = useCallback(async () => {
    if (sipStatus === 'REGISTERED') {
      const held = await sipService.toggleHold();
      setIsOnHold(held);
    } else {
      setIsOnHold(prev => !prev);
    }
  }, [sipStatus]);

  const handleDtmf = useCallback((digit: string) => {
    setDialNumber(p => p + digit);
    if (currentCall && sipStatus === 'REGISTERED') {
      sipService.sendDtmf(digit);
    }
  }, [currentCall, sipStatus]);

  const statusColors = {
    AVAILABLE: 'bg-green-500',
    ON_CALL: 'bg-blue-500',
    BREAK: 'bg-yellow-500',
    AFTER_CALL: 'bg-purple-500',
  };

  const statusLabels = {
    AVAILABLE: 'Disponible',
    ON_CALL: 'En Appel',
    BREAK: 'En Pause',
    AFTER_CALL: 'Post-Appel',
  };

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const dialPad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  const isOnCall = agentStatus === 'ON_CALL' || (currentCall && ['IN_PROGRESS', 'ON_HOLD', 'RINGING', 'DIALING'].includes(currentCall.state));

  return (
    <>
      <Header title="Softphone" subtitle="Interface Agent" />
      {/* Hidden audio element for remote stream */}
      <audio ref={remoteAudioRef} autoPlay playsInline />

      <div className="flex-1 overflow-auto p-6">
        {/* SIP Connection Status Bar */}
        <div className={`mb-4 p-3 rounded-xl flex items-center justify-between text-sm ${
          sipStatus === 'REGISTERED' ? 'bg-green-50 text-green-700 border border-green-200' :
          sipStatus === 'CONNECTING' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
          sipStatus === 'ERROR' ? 'bg-red-50 text-red-700 border border-red-200' :
          'bg-gray-50 text-gray-600 border border-gray-200'
        }`}>
          <div className="flex items-center gap-2">
            {sipStatus === 'REGISTERED' ? <Wifi size={16} /> : <WifiOff size={16} />}
            <span>
              {sipStatus === 'REGISTERED' ? 'SIP Connecte — WebRTC actif' :
               sipStatus === 'CONNECTING' ? 'Connexion SIP en cours...' :
               sipStatus === 'ERROR' ? `Erreur: ${sipError || 'Connexion echouee'}` :
               'SIP Deconnecte — Mode API fallback'}
            </span>
          </div>
          {sipStatus !== 'REGISTERED' ? (
            <button onClick={connectSip} className="px-3 py-1 bg-white rounded-lg border hover:bg-gray-50 transition-colors">
              Connecter SIP
            </button>
          ) : (
            <button onClick={disconnectSip} className="px-3 py-1 bg-white rounded-lg border hover:bg-gray-50 transition-colors">
              Deconnecter
            </button>
          )}
        </div>

        {/* Incoming Call Alert */}
        {incomingCall && (
          <div className="mb-4 p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-3">
              <PhoneIncoming size={24} className="text-blue-600" />
              <div>
                <p className="font-semibold text-blue-800">Appel entrant</p>
                <p className="text-sm text-blue-600">{incomingCall.remoteNumber}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleAnswer} className="px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors flex items-center gap-2">
                <Phone size={16} /> Repondre
              </button>
              <button onClick={() => { sipService.hangup(); setIncomingCall(null); }} className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors flex items-center gap-2">
                <PhoneOff size={16} /> Rejeter
              </button>
            </div>
          </div>
        )}

        {sipError && !incomingCall && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm">
            {sipError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Softphone */}
          <div className="lg:col-span-4">
            {/* Status */}
            <div className="glass-card p-4 mb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${statusColors[agentStatus]} animate-pulse`} />
                  <span className="font-semibold text-gray-800">{statusLabels[agentStatus]}</span>
                </div>
                <select
                  value={agentStatus}
                  onChange={(e) => {
                    const status = e.target.value as AgentState;
                    setAgentStatus(status);
                    socket?.emit('agent:set_status', { status });
                  }}
                  className="glass-input w-auto py-1 px-3 text-sm"
                >
                  <option value="AVAILABLE">Disponible</option>
                  <option value="BREAK">Pause</option>
                </select>
              </div>
            </div>

            {/* Dialer */}
            <div className="glass-card p-6">
              {/* Display */}
              <div className="text-center mb-4">
                <input
                  type="text"
                  value={dialNumber}
                  onChange={(e) => setDialNumber(e.target.value)}
                  placeholder="+33 ..."
                  className="text-2xl font-mono text-center bg-transparent border-none outline-none w-full text-gray-800 placeholder-gray-300"
                />
                {isOnCall && (
                  <div className="flex items-center justify-center gap-2 mt-2 text-blue-600">
                    <Clock size={14} />
                    <span className="font-mono text-lg">{formatTime(callDuration)}</span>
                    {currentCall?.state === 'ON_HOLD' && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">EN ATTENTE</span>
                    )}
                  </div>
                )}
              </div>

              {/* Dial Pad */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {dialPad.map((key) => (
                  <button
                    key={key}
                    onClick={() => handleDtmf(key)}
                    className="py-3 text-lg font-semibold text-gray-700 rounded-xl hover:bg-white/40 transition-colors active:scale-95"
                  >
                    {key}
                  </button>
                ))}
              </div>

              {/* Call Controls */}
              {isOnCall ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={handleToggleMute}
                      className={`p-3 rounded-xl transition-colors ${isMuted ? 'bg-red-100 text-red-600' : 'bg-white/40 text-gray-600 hover:bg-white/60'}`}
                    >
                      {isMuted ? <MicOff size={18} className="mx-auto" /> : <Mic size={18} className="mx-auto" />}
                    </button>
                    <button
                      onClick={() => setIsSpeakerOff(!isSpeakerOff)}
                      className={`p-3 rounded-xl transition-colors ${isSpeakerOff ? 'bg-red-100 text-red-600' : 'bg-white/40 text-gray-600 hover:bg-white/60'}`}
                    >
                      {isSpeakerOff ? <VolumeX size={18} className="mx-auto" /> : <Volume2 size={18} className="mx-auto" />}
                    </button>
                    <button
                      onClick={handleToggleHold}
                      className={`p-3 rounded-xl transition-colors ${isOnHold ? 'bg-yellow-100 text-yellow-600' : 'bg-white/40 text-gray-600 hover:bg-white/60'}`}
                    >
                      {isOnHold ? <Play size={18} className="mx-auto" /> : <Pause size={18} className="mx-auto" />}
                    </button>
                    <button className="p-3 rounded-xl bg-white/40 text-gray-600 hover:bg-white/60 transition-colors">
                      <ArrowRightLeft size={18} className="mx-auto" />
                    </button>
                  </div>
                  <button onClick={handleHangup} className="w-full py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors">
                    <PhoneOff size={18} /> Raccrocher
                  </button>
                </div>
              ) : (
                <button onClick={handleDial} disabled={!dialNumber} className="glass-button w-full flex items-center justify-center gap-2 disabled:opacity-50">
                  <Phone size={18} /> Appeler
                </button>
              )}
            </div>
          </div>

          {/* Center: Lead Info + Transcription */}
          <div className="lg:col-span-5 space-y-4">
            {/* Current Lead */}
            <div className="glass-card p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold">
                  <User size={18} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">Jean Martin</p>
                  <p className="text-sm text-gray-500">Tech Corp — Lead Score: 85</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-2 rounded-lg bg-white/30">
                  <p className="text-gray-500">Telephone</p>
                  <p className="font-medium text-gray-800">+33 6 12 34 56 78</p>
                </div>
                <div className="p-2 rounded-lg bg-white/30">
                  <p className="text-gray-500">Email</p>
                  <p className="font-medium text-gray-800">jean@techcorp.fr</p>
                </div>
                <div className="p-2 rounded-lg bg-white/30">
                  <p className="text-gray-500">Statut</p>
                  <p className="font-medium text-blue-600">Contacte</p>
                </div>
                <div className="p-2 rounded-lg bg-white/30">
                  <p className="text-gray-500">Appels precedents</p>
                  <p className="font-medium text-gray-800">3</p>
                </div>
              </div>
            </div>

            {/* Transcription Live */}
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare size={16} className="text-primary-500" />
                <h3 className="font-semibold text-gray-800">Transcription Live</h3>
                {isOnCall && (
                  <div className="ml-auto flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-xs text-red-500 font-medium">EN DIRECT</span>
                  </div>
                )}
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {transcription.length > 0 ? (
                  transcription.map((line, i) => (
                    <div key={i} className={`p-2 rounded-lg text-sm ${line.startsWith('Client') ? 'bg-blue-50/50 text-blue-800' : 'bg-primary-50/50 text-primary-800'}`}>
                      {line}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-400 text-center py-4">
                    {isOnCall ? 'En attente de la transcription...' : 'La transcription apparaitra ici pendant l\'appel'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right: AI Assist */}
          <div className="lg:col-span-3 space-y-4">
            {/* Sentiment */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Sentiment Client</h3>
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-green-100 to-green-200 mb-2">
                  <span className="text-2xl">😊</span>
                </div>
                <p className="text-sm font-medium text-green-600">Positif (78%)</p>
                <div className="w-full h-2 bg-gray-200 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-400 to-green-500 rounded-full" style={{ width: '78%' }} />
                </div>
              </div>
            </div>

            {/* AI Suggestions */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Suggestions IA</h3>
              <div className="space-y-2">
                {suggestions.length > 0 ? (
                  suggestions.map((s, i) => (
                    <div key={i} className="p-3 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 border border-primary-200/50 text-sm text-gray-700 cursor-pointer hover:shadow-sm transition-all">
                      {s}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-400 text-center py-2">Les suggestions IA apparaitront pendant l'appel</p>
                )}
              </div>
            </div>

            {/* Call Script */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Script d'Appel</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="p-2 rounded-lg bg-green-50/50 border-l-2 border-green-400">1. Accueil et identification</div>
                <div className="p-2 rounded-lg bg-primary-50/50 border-l-2 border-primary-400 font-medium">2. Presentation de l'offre</div>
                <div className="p-2 rounded-lg bg-white/30">3. Gestion des objections</div>
                <div className="p-2 rounded-lg bg-white/30">4. Cloture et next steps</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
