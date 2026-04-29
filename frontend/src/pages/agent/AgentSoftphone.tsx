import React, { useState } from 'react';
import {
  Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX,
  Pause, Play, ArrowRightLeft, Clock, User, MessageSquare,
} from 'lucide-react';
import Header from '../../components/layout/Header';

type AgentState = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL';

export default function AgentSoftphone() {
  const [agentStatus, setAgentStatus] = useState<AgentState>('AVAILABLE');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOff, setIsSpeakerOff] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [dialNumber, setDialNumber] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [transcription, setTranscription] = useState<string[]>([
    'Client: Bonjour, je voudrais des informations sur votre offre.',
    'Agent: Bien sur, je serais ravi de vous aider. Quelle offre vous interesse ?',
    'Client: L\'offre PRO pour les centres d\'appels.',
  ]);
  const [suggestions, setSuggestions] = useState([
    'Mentionner la reduction de 20% pour les nouveaux clients',
    'Proposer une demo personnalisee',
    'Parler de la fonctionnalite IA native',
  ]);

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

  const handleDial = () => {
    if (dialNumber) {
      setAgentStatus('ON_CALL');
      setCallDuration(0);
    }
  };

  const handleHangup = () => {
    setAgentStatus('AFTER_CALL');
    setDialNumber('');
    setCallDuration(0);
  };

  const dialPad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  return (
    <>
      <Header title="Softphone" subtitle="Interface Agent" />
      <div className="flex-1 overflow-auto p-6">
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
                  onChange={(e) => setAgentStatus(e.target.value as AgentState)}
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
                {agentStatus === 'ON_CALL' && (
                  <div className="flex items-center justify-center gap-2 mt-2 text-blue-600">
                    <Clock size={14} />
                    <span className="font-mono text-lg">{formatTime(callDuration)}</span>
                  </div>
                )}
              </div>

              {/* Dial Pad */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                {dialPad.map((key) => (
                  <button
                    key={key}
                    onClick={() => setDialNumber((p) => p + key)}
                    className="py-3 text-lg font-semibold text-gray-700 rounded-xl hover:bg-white/40 transition-colors active:scale-95"
                  >
                    {key}
                  </button>
                ))}
              </div>

              {/* Call Controls */}
              {agentStatus === 'ON_CALL' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => setIsMuted(!isMuted)}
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
                      onClick={() => setIsOnHold(!isOnHold)}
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
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-xs text-red-500 font-medium">EN DIRECT</span>
                </div>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {transcription.map((line, i) => (
                  <div key={i} className={`p-2 rounded-lg text-sm ${line.startsWith('Client') ? 'bg-blue-50/50 text-blue-800' : 'bg-primary-50/50 text-primary-800'}`}>
                    {line}
                  </div>
                ))}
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
                {suggestions.map((s, i) => (
                  <div key={i} className="p-3 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50 border border-primary-200/50 text-sm text-gray-700 cursor-pointer hover:shadow-sm transition-all">
                    {s}
                  </div>
                ))}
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
