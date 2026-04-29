import React, { useState } from 'react';
import { Users, Phone, PhoneIncoming, Clock, Activity, Eye, MessageSquare, PhoneForwarded } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/shared/StatCard';

interface LiveAgent {
  id: string;
  name: string;
  status: 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL' | 'OFFLINE';
  currentCall?: { number: string; duration: number; sentiment: number };
}

export default function SupervisorWallboard() {
  const [agents] = useState<LiveAgent[]>([
    { id: '1', name: 'Marc Dupont', status: 'ON_CALL', currentCall: { number: '+33612345678', duration: 245, sentiment: 0.78 } },
    { id: '2', name: 'Sophie Bernard', status: 'ON_CALL', currentCall: { number: '+33623456789', duration: 123, sentiment: 0.45 } },
    { id: '3', name: 'Lucas Petit', status: 'AVAILABLE' },
    { id: '4', name: 'Emma Robert', status: 'BREAK' },
    { id: '5', name: 'Thomas Richard', status: 'AFTER_CALL' },
  ]);

  const [queue] = useState([
    { id: '1', number: '+33634567890', waitTime: 45, campaign: 'Prospection Q2' },
    { id: '2', number: '+33645678901', waitTime: 23, campaign: 'Support Client' },
  ]);

  const statusColors: Record<string, string> = {
    AVAILABLE: 'bg-green-400',
    ON_CALL: 'bg-blue-400',
    BREAK: 'bg-yellow-400',
    AFTER_CALL: 'bg-purple-400',
    OFFLINE: 'bg-gray-400',
  };

  const statusLabels: Record<string, string> = {
    AVAILABLE: 'Disponible',
    ON_CALL: 'En Appel',
    BREAK: 'Pause',
    AFTER_CALL: 'Post-Appel',
    OFFLINE: 'Hors ligne',
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const getSentimentEmoji = (s: number) => s >= 0.7 ? '😊' : s >= 0.4 ? '😐' : '😟';
  const getSentimentColor = (s: number) => s >= 0.7 ? 'text-green-600' : s >= 0.4 ? 'text-yellow-600' : 'text-red-600';

  return (
    <>
      <Header title="Wallboard Live" subtitle="Supervision en temps reel" />
      <div className="flex-1 overflow-auto p-6">
        {/* Live Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <StatCard title="Agents En Ligne" value={agents.filter(a => a.status !== 'OFFLINE').length} icon={Users} color="green" />
          <StatCard title="En Appel" value={agents.filter(a => a.status === 'ON_CALL').length} icon={Phone} color="blue" />
          <StatCard title="File d'Attente" value={queue.length} icon={PhoneIncoming} color="orange" />
          <StatCard title="Attente Moy." value="34s" icon={Clock} color="purple" />
          <StatCard title="Appels/Heure" value="24" icon={Activity} color="green" />
          <StatCard title="Satisfaction" value="4.2" icon={MessageSquare} color="blue" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Agents Grid */}
          <div className="lg:col-span-2">
            <div className="glass-card p-5">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Agents en temps reel</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {agents.map((agent) => (
                  <div key={agent.id} className={`p-4 rounded-xl border transition-all ${agent.status === 'ON_CALL' ? 'bg-blue-50/50 border-blue-200' : 'bg-white/30 border-white/20'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${statusColors[agent.status]}`} />
                        <span className="font-semibold text-gray-800 text-sm">{agent.name}</span>
                      </div>
                      <span className="text-xs text-gray-500">{statusLabels[agent.status]}</span>
                    </div>

                    {agent.currentCall && (
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-500 font-mono">{agent.currentCall.number}</span>
                          <span className="font-medium text-blue-600">{formatTime(agent.currentCall.duration)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className={`text-sm ${getSentimentColor(agent.currentCall.sentiment)}`}>
                            {getSentimentEmoji(agent.currentCall.sentiment)} {Math.round(agent.currentCall.sentiment * 100)}%
                          </span>
                          <div className="flex gap-1">
                            <button className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors" title="Ecouter">
                              <Eye size={14} />
                            </button>
                            <button className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors" title="Chuchoter">
                              <MessageSquare size={14} />
                            </button>
                            <button className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors" title="Intervenir">
                              <PhoneForwarded size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Queue + Alerts */}
          <div className="space-y-4">
            {/* Queue */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-gray-800 mb-3">File d'Attente</h3>
              {queue.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Aucun appel en attente</p>
              ) : (
                <div className="space-y-2">
                  {queue.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-primary-50/50 border border-primary-200/50">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm text-gray-700">{item.number}</span>
                        <span className="text-xs font-medium text-primary-600">{item.waitTime}s</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{item.campaign}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Alerts */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-gray-800 mb-3">Alertes IA</h3>
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-yellow-50/80 border border-yellow-200 text-sm">
                  <p className="font-medium text-yellow-800">Sentiment bas detecte</p>
                  <p className="text-yellow-600 text-xs mt-1">Sophie Bernard — Appel #2847</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-sm">
                  <p className="font-medium text-blue-800">Opportunite de vente detectee</p>
                  <p className="text-blue-600 text-xs mt-1">Marc Dupont — Appel #2845</p>
                </div>
                <div className="p-3 rounded-xl bg-green-50/80 border border-green-200 text-sm">
                  <p className="font-medium text-green-800">Score qualite excellent</p>
                  <p className="text-green-600 text-xs mt-1">Marc Dupont — 95/100</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
