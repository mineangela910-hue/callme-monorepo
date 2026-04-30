import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX,
  Pause, Play, ArrowRightLeft, Clock, User, MessageSquare,
  PhoneIncoming, Wifi, WifiOff, Settings, Hash,
  FileText, Star, Calendar, Ban, Voicemail, ThumbsUp, ThumbsDown,
  ChevronDown, CheckCircle, XCircle, AlertTriangle,
} from 'lucide-react';
import Header from '../../components/layout/Header';
import { sipService, SipStatus, CallSession, CallState } from '../../services/sipService';
import { useSocketStore } from '../../store/socketStore';

type AgentState = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL';

interface QualificationStatus {
  id: string;
  label: string;
  icon: typeof Phone;
  color: string;
  subQualifications?: string[];
}

const QUALIFICATION_STATUSES: QualificationStatus[] = [
  { id: 'RDV', label: 'Rendez-vous', icon: Calendar, color: 'text-emerald-500', subQualifications: ['RDV Confirme', 'RDV a Confirmer', 'RDV Reporte'] },
  { id: 'RAPPEL', label: 'A Rappeler', icon: Phone, color: 'text-blue-500', subQualifications: ['Rappel Demain', 'Rappel Semaine', 'Rappel Mois'] },
  { id: 'INTERESSE', label: 'Interesse', icon: ThumbsUp, color: 'text-primary-500', subQualifications: ['Chaud', 'Tiede', 'Froid'] },
  { id: 'REPONDEUR', label: 'Repondeur', icon: Voicemail, color: 'text-amber-500' },
  { id: 'INJOIGNABLE', label: 'Injoignable', icon: XCircle, color: 'text-gray-500' },
  { id: 'REFUSE', label: 'Refuse', icon: ThumbsDown, color: 'text-red-500', subQualifications: ['Pas Interesse', 'Trop Cher', 'Concurrence', 'Ne Pas Rappeler'] },
  { id: 'BLOCTEL', label: 'Bloctel', icon: Ban, color: 'text-red-600' },
  { id: 'FAUX_NUMERO', label: 'Faux Numero', icon: AlertTriangle, color: 'text-orange-500' },
];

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
  const [notes, setNotes] = useState('');
  const [showDialPad, setShowDialPad] = useState(false);
  const [selectedQualification, setSelectedQualification] = useState<string | null>(null);
  const [selectedSubQual, setSelectedSubQual] = useState<string | null>(null);
  const [interestLevel, setInterestLevel] = useState<number>(3);
  const [showQualification, setShowQualification] = useState(false);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const socket = useSocketStore(s => s.socket);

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
      setShowQualification(true);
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
      extension: '1001',
      password: '',
      displayName: 'Agent CallMe',
    });
  }, []);

  const disconnectSip = useCallback(() => {
    sipService.disconnect();
  }, []);

  const handleDial = useCallback(async () => {
    if (!dialNumber) return;

    if (sipStatus === 'REGISTERED') {
      await sipService.dial(dialNumber);
    } else {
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
      setShowQualification(true);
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

  const handleQualificationSubmit = useCallback(() => {
    if (!selectedQualification) return;
    socket?.emit('call:qualified', {
      qualification: selectedQualification,
      subQualification: selectedSubQual,
      interestLevel,
      notes,
    });
    setShowQualification(false);
    setSelectedQualification(null);
    setSelectedSubQual(null);
    setInterestLevel(3);
    setNotes('');
    setAgentStatus('AVAILABLE');
    setTranscription([]);
    setSuggestions([]);
  }, [selectedQualification, selectedSubQual, interestLevel, notes, socket]);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const dialPad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  const isOnCall = agentStatus === 'ON_CALL' || (currentCall && ['IN_PROGRESS', 'ON_HOLD', 'RINGING', 'DIALING'].includes(currentCall.state));

  const statusColors: Record<AgentState, string> = {
    AVAILABLE: 'bg-emerald-500',
    ON_CALL: 'bg-blue-500',
    BREAK: 'bg-amber-500',
    AFTER_CALL: 'bg-purple-500',
  };

  const statusLabels: Record<AgentState, string> = {
    AVAILABLE: 'Disponible',
    ON_CALL: 'En Appel',
    BREAK: 'En Pause',
    AFTER_CALL: 'Post-Appel',
  };

  const selectedQualObj = QUALIFICATION_STATUSES.find(q => q.id === selectedQualification);

  return (
    <>
      <Header
        title="Espace Agent"
        subtitle={statusLabels[agentStatus]}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}>
              <span className={`w-2 h-2 rounded-full ${statusColors[agentStatus]}`} />
              {statusLabels[agentStatus]}
            </div>
            {sipStatus !== 'REGISTERED' ? (
              <button onClick={connectSip} className="glass-button text-xs py-1.5 px-3 flex items-center gap-1">
                <Wifi size={12} /> Connecter SIP
              </button>
            ) : (
              <button onClick={disconnectSip} className="glass-button-secondary text-xs py-1.5 px-3 flex items-center gap-1">
                <WifiOff size={12} /> SIP Actif
              </button>
            )}
          </div>
        }
      />
      <audio ref={remoteAudioRef} autoPlay playsInline />

      <div className="flex-1 overflow-auto p-4">
        {/* SIP Status Banner */}
        <AnimatePresence>
          {sipError && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-3 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 flex items-center gap-2"
            >
              <AlertTriangle size={14} /> {sipError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Incoming Call Overlay */}
        <AnimatePresence>
          {incomingCall && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-50 flex items-center justify-center"
              style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            >
              <div className="glass-card-solid p-8 text-center max-w-sm">
                <motion.div
                  className="w-20 h-20 mx-auto rounded-full bg-blue-500/20 flex items-center justify-center mb-4"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <PhoneIncoming size={36} className="text-blue-500" />
                </motion.div>
                <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Appel entrant</p>
                <p className="text-xl font-mono mt-1" style={{ color: 'var(--text-primary)' }}>{incomingCall.remoteNumber}</p>
                <div className="flex gap-3 mt-6 justify-center">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAnswer}
                    className="px-6 py-3 bg-emerald-500 text-white rounded-2xl font-semibold flex items-center gap-2 shadow-lg shadow-emerald-500/30"
                  >
                    <Phone size={18} /> Repondre
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { sipService.hangup(); setIncomingCall(null); }}
                    className="px-6 py-3 bg-red-500 text-white rounded-2xl font-semibold flex items-center gap-2 shadow-lg shadow-red-500/30"
                  >
                    <PhoneOff size={18} /> Refuser
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Qualification Modal */}
        <AnimatePresence>
          {showQualification && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="glass-card-solid p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto"
              >
                <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Qualification de l'appel</h3>
                <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Selectionnez un statut obligatoire</p>

                {/* Status Grid */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {QUALIFICATION_STATUSES.map(q => (
                    <motion.button
                      key={q.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => { setSelectedQualification(q.id); setSelectedSubQual(null); }}
                      className={`p-3 rounded-xl text-left flex items-center gap-2.5 transition-all border text-sm ${
                        selectedQualification === q.id
                          ? 'border-primary-500 shadow-md'
                          : ''
                      }`}
                      style={{
                        background: selectedQualification === q.id ? 'var(--bg-card-solid)' : 'var(--bg-card)',
                        borderColor: selectedQualification === q.id ? 'var(--color-primary)' : 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <q.icon size={16} className={q.color} />
                      <span className="font-medium">{q.label}</span>
                    </motion.button>
                  ))}
                </div>

                {/* Sub-qualifications */}
                <AnimatePresence>
                  {selectedQualObj?.subQualifications && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-4 overflow-hidden"
                    >
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Sous-qualification</p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedQualObj.subQualifications.map(sub => (
                          <button
                            key={sub}
                            onClick={() => setSelectedSubQual(sub)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                              selectedSubQual === sub ? 'border-primary-500' : ''
                            }`}
                            style={{
                              background: selectedSubQual === sub ? 'var(--bg-card-solid)' : 'var(--bg-card)',
                              borderColor: selectedSubQual === sub ? 'var(--color-primary)' : 'var(--border-color)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Interest Level */}
                {selectedQualification === 'INTERESSE' && (
                  <div className="mb-4">
                    <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Niveau d'interet</p>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(level => (
                        <button
                          key={level}
                          onClick={() => setInterestLevel(level)}
                          className="p-1"
                        >
                          <Star size={20} className={level <= interestLevel ? 'text-primary-500 fill-primary-500' : ''} style={level > interestLevel ? { color: 'var(--text-muted)' } : undefined} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="mb-4">
                  <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Notes</p>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={3}
                    className="glass-input text-xs"
                    placeholder="Ajouter une note..."
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleQualificationSubmit}
                    disabled={!selectedQualification}
                    className="glass-button flex-1 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    <CheckCircle size={16} /> Valider
                  </button>
                  <button
                    onClick={() => { setShowQualification(false); setAgentStatus('AVAILABLE'); }}
                    className="glass-button-secondary px-4 text-sm"
                  >
                    Passer
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-120px)]">
          {/* Left — Softphone */}
          <div className="lg:col-span-3">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-card p-4 h-full flex flex-col"
            >
              {/* Softphone UI */}
              <div className="flex-1 flex flex-col items-center justify-center">
                {/* Call State Visual */}
                {isOnCall ? (
                  <motion.div
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className="text-center mb-4"
                  >
                    <motion.div
                      className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-3 relative"
                      style={{ background: isOnHold ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)' }}
                      animate={isOnHold ? {} : { scale: [1, 1.05, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      {isOnHold ? (
                        <Pause size={32} className="text-amber-500" />
                      ) : (
                        <Phone size={32} className="text-blue-500" />
                      )}
                    </motion.div>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {currentCall?.state === 'DIALING' ? 'Composition...' :
                       currentCall?.state === 'RINGING' ? 'Sonnerie...' :
                       isOnHold ? 'En attente' : 'En cours'}
                    </p>
                    <p className="text-lg font-mono font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                      {currentCall?.remoteNumber || dialNumber}
                    </p>
                    <p className="text-2xl font-mono font-bold gradient-text mt-1">{formatTime(callDuration)}</p>
                  </motion.div>
                ) : (
                  <div className="text-center mb-4 w-full">
                    <input
                      type="text"
                      value={dialNumber}
                      onChange={e => setDialNumber(e.target.value)}
                      placeholder="+33 1 23 45 67 89"
                      className="glass-input text-center text-lg font-mono py-3 mb-2"
                      onKeyDown={e => e.key === 'Enter' && handleDial()}
                    />
                  </div>
                )}

                {/* Dial Pad */}
                <AnimatePresence>
                  {(showDialPad || !isOnCall) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="grid grid-cols-3 gap-1.5 mb-3 w-full max-w-[200px] overflow-hidden"
                    >
                      {dialPad.map(digit => (
                        <motion.button
                          key={digit}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleDtmf(digit)}
                          className="p-2.5 rounded-xl text-center font-semibold text-sm transition-colors"
                          style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                        >
                          {digit}
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Call Controls */}
                <div className="flex items-center justify-center gap-2 mt-2">
                  {isOnCall ? (
                    <>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={handleToggleMute}
                        className={`p-3 rounded-full transition-all ${isMuted ? 'bg-red-500/20 text-red-500' : ''}`}
                        style={!isMuted ? { background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' } : undefined}
                        title={isMuted ? 'Unmute' : 'Mute'}
                      >
                        {isMuted ? <MicOff size={18} /> : <Mic size={18} />}
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={handleToggleHold}
                        className={`p-3 rounded-full transition-all ${isOnHold ? 'bg-amber-500/20 text-amber-500' : ''}`}
                        style={!isOnHold ? { background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' } : undefined}
                        title={isOnHold ? 'Reprendre' : 'Attente'}
                      >
                        {isOnHold ? <Play size={18} /> : <Pause size={18} />}
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setShowDialPad(!showDialPad)}
                        className="p-3 rounded-full transition-all"
                        style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
                        title="Clavier"
                      >
                        <Hash size={18} />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        className="p-3 rounded-full transition-all"
                        style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
                        title="Transferer"
                      >
                        <ArrowRightLeft size={18} />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={handleHangup}
                        className="p-3 rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30"
                        title="Raccrocher"
                      >
                        <PhoneOff size={18} />
                      </motion.button>
                    </>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={handleDial}
                      disabled={!dialNumber}
                      className="glass-button w-full max-w-[200px] flex items-center justify-center gap-2 py-3 disabled:opacity-50"
                    >
                      <Phone size={18} /> Appeler
                    </motion.button>
                  )}
                </div>

                {/* Audio Settings */}
                <button
                  onClick={() => setIsSpeakerOff(!isSpeakerOff)}
                  className="mt-3 flex items-center gap-1.5 text-xs mx-auto"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Settings size={12} />
                  {isSpeakerOff ? <VolumeX size={12} /> : <Volume2 size={12} />}
                  Audio
                </button>
              </div>
            </motion.div>
          </div>

          {/* Center — Client Info & Script (Workspace Isole) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Client Info Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-4"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold shadow-md">
                  <User size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {currentCall?.remoteNumber || dialNumber || 'Aucun appel'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Lead #12345 — Prospection Q2</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-card)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Appels</p>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>3</p>
                </div>
                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-card)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Dernier</p>
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>il y a 2j</p>
                </div>
                <div className="p-2 rounded-lg" style={{ background: 'var(--bg-card)' }}>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Score</p>
                  <p className="text-sm font-bold text-primary-500">72</p>
                </div>
              </div>
            </motion.div>

            {/* Script / Notes */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-4 flex-1"
            >
              <div className="flex items-center gap-2 mb-3">
                <FileText size={14} style={{ color: 'var(--color-primary)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Script & Notes</h3>
              </div>
              <div className="p-3 rounded-lg mb-3 text-xs leading-relaxed" style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)' }}>
                <p className="font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Script d'accueil :</p>
                <p>"Bonjour [prenom], je suis [agent] de CallMe. Je vous contacte suite a votre demande. Avez-vous quelques minutes ?"</p>
              </div>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={4}
                className="glass-input text-xs"
                placeholder="Notes de l'appel..."
              />
            </motion.div>
          </div>

          {/* Right — AI Assist & Live Transcription */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* AI Suggestions */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 }}
              className="glass-card p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare size={14} style={{ color: 'var(--color-primary)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Agent Assist IA</h3>
              </div>
              {suggestions.length > 0 ? (
                <div className="space-y-2">
                  {suggestions.map((s, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-2.5 rounded-lg text-xs"
                      style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                    >
                      {s}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                  Les suggestions IA apparaitront ici pendant l'appel...
                </p>
              )}
            </motion.div>

            {/* Live Transcription */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 }}
              className="glass-card p-4 flex-1"
            >
              <div className="flex items-center gap-2 mb-3">
                <Mic size={14} style={{ color: 'var(--color-primary)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Transcription Live</h3>
                {isOnCall && (
                  <motion.span
                    className="ml-auto flex items-center gap-1 text-[10px] font-medium text-emerald-500"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> En direct
                  </motion.span>
                )}
              </div>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {transcription.length > 0 ? (
                  transcription.map((t, i) => (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs p-2 rounded-lg"
                      style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}
                    >
                      {t}
                    </motion.p>
                  ))
                ) : (
                  <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                    La transcription apparaitra ici en temps reel...
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
