import { useState, useEffect, useMemo } from 'react';
import { Users, Phone, PhoneIncoming, Clock, Activity, Eye, MessageSquare, PhoneForwarded } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/shared/StatCard';
import { useSocketStore } from '../../store/socketStore';

interface LiveAgent {
  id: string;
  name: string;
  status: 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL' | 'OFFLINE';
  currentCall?: { number: string; duration: number; sentiment: number };
}

export default function SupervisorWallboard() {
  const realtimeAgents = useSocketStore(s => s.realtimeAgents);
  const queueItems = useSocketStore(s => s.queueItems);
  const notifications = useSocketStore(s => s.notifications);
  const connected = useSocketStore(s => s.connected);
  const socket = useSocketStore(s => s.socket);

  const [callDurations, setCallDurations] = useState<Record<string, number>>({});

  // Build agents list from WebSocket data, with fallback demo data when disconnected
  const agents: LiveAgent[] = useMemo(() => {
    if (realtimeAgents.length > 0) {
      return realtimeAgents.map(ra => ({
        id: ra.userId,
        name: `${ra.firstName || ''} ${ra.lastName || ''}`.trim() || ra.userId,
        status: ra.status,
        currentCall: ra.currentCallId ? {
          number: ra.currentCallId,
          duration: callDurations[ra.userId] || 0,
          sentiment: ra.sentiment || 0.5,
        } : undefined,
      }));
    }

    // Fallback: show demo data when not connected
    return [
      { id: '1', name: 'Marc Dupont', status: 'ON_CALL' as const, currentCall: { number: '+33612345678', duration: 245, sentiment: 0.78 } },
      { id: '2', name: 'Sophie Bernard', status: 'ON_CALL' as const, currentCall: { number: '+33623456789', duration: 123, sentiment: 0.45 } },
      { id: '3', name: 'Lucas Petit', status: 'AVAILABLE' as const },
      { id: '4', name: 'Emma Robert', status: 'BREAK' as const },
      { id: '5', name: 'Thomas Richard', status: 'AFTER_CALL' as const },
    ];
  }, [realtimeAgents, callDurations]);

  const queue = useMemo(() => {
    if (queueItems.length > 0) {
      return queueItems.map(qi => ({
        id: qi.callId,
        number: qi.phoneNumber,
        waitTime: qi.waitTime,
        campaign: qi.queue,
      }));
    }

    return [
      { id: '1', number: '+33634567890', waitTime: 45, campaign: 'Prospection Q2' },
      { id: '2', number: '+33645678901', waitTime: 23, campaign: 'Support Client' },
    ];
  }, [queueItems]);

  const aiAlerts = useMemo(() => {
    const aiNotifs = notifications.filter(n => n.type === 'ai_alert').slice(0, 5);
    if (aiNotifs.length > 0) return aiNotifs;

    return [
      { id: 'demo-1', type: 'warning' as const, title: 'Sentiment bas detecte', message: 'Sophie Bernard — Appel #2847', timestamp: new Date().toISOString(), read: false },
      { id: 'demo-2', type: 'info' as const, title: 'Opportunite de vente detectee', message: 'Marc Dupont — Appel #2845', timestamp: new Date().toISOString(), read: false },
      { id: 'demo-3', type: 'success' as const, title: 'Score qualite excellent', message: 'Marc Dupont — 95/100', timestamp: new Date().toISOString(), read: false },
    ];
  }, [notifications]);

  // Update call durations every second for active agents
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDurations(prev => {
        const next = { ...prev };
        for (const agent of realtimeAgents) {
          if (agent.status === 'ON_CALL') {
            next[agent.userId] = (next[agent.userId] || 0) + 1;
          } else {
            delete next[agent.userId];
          }
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [realtimeAgents]);

  // Supervisor listen/whisper/barge actions
  const handleListen = (callId: string) => {
    socket?.emit('supervisor:listen', { callId });
  };

  const handleWhisper = (callId: string) => {
    socket?.emit('supervisor:whisper', { callId });
  };

  const handleBarge = (callId: string) => {
    socket?.emit('supervisor:barge', { callId });
  };

  // Computed stats
  const onlineAgents = agents.filter(a => a.status !== 'OFFLINE').length;
  const onCallAgents = agents.filter(a => a.status === 'ON_CALL').length;
  const avgWaitTime = queue.length > 0
    ? Math.round(queue.reduce((sum, q) => sum + q.waitTime, 0) / queue.length)
    : 0;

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

  const alertColors: Record<string, { bg: string; border: string; title: string; subtitle: string }> = {
    warning: { bg: 'bg-yellow-50/80', border: 'border-yellow-200', title: 'text-yellow-800', subtitle: 'text-yellow-600' },
    ai_alert: { bg: 'bg-orange-50/80', border: 'border-orange-200', title: 'text-orange-800', subtitle: 'text-orange-600' },
    info: { bg: 'bg-blue-50/80', border: 'border-blue-200', title: 'text-blue-800', subtitle: 'text-blue-600' },
    success: { bg: 'bg-green-50/80', border: 'border-green-200', title: 'text-green-800', subtitle: 'text-green-600' },
    error: { bg: 'bg-red-50/80', border: 'border-red-200', title: 'text-red-800', subtitle: 'text-red-600' },
  };

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const getSentimentEmoji = (s: number) => s >= 0.7 ? '😊' : s >= 0.4 ? '😐' : '😟';
  const getSentimentColor = (s: number) => s >= 0.7 ? 'text-green-600' : s >= 0.4 ? 'text-yellow-600' : 'text-red-600';

  return (
    <>
      <Header title="Wallboard Live" subtitle="Supervision en temps reel" />
      <div className="flex-1 overflow-auto p-6">
        {/* Connection Status */}
        {!connected && (
          <div className="mb-4 p-3 rounded-xl bg-yellow-50 text-yellow-700 border border-yellow-200 text-sm flex items-center gap-2">
            <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
            Donnees de demonstration — Connectez le WebSocket pour les donnees temps reel
          </div>
        )}

        {/* Live Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <StatCard title="Agents En Ligne" value={onlineAgents} icon={Users} color="green" />
          <StatCard title="En Appel" value={onCallAgents} icon={Phone} color="blue" />
          <StatCard title="File d'Attente" value={queue.length} icon={PhoneIncoming} color="orange" />
          <StatCard title="Attente Moy." value={`${avgWaitTime}s`} icon={Clock} color="purple" />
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
                            <button
                              onClick={() => handleListen(agent.currentCall!.number)}
                              className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors"
                              title="Ecouter"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={() => handleWhisper(agent.currentCall!.number)}
                              className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors"
                              title="Chuchoter"
                            >
                              <MessageSquare size={14} />
                            </button>
                            <button
                              onClick={() => handleBarge(agent.currentCall!.number)}
                              className="p-1.5 rounded-lg hover:bg-white/60 text-gray-500 transition-colors"
                              title="Intervenir"
                            >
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
                {aiAlerts.map((alert) => {
                  const colors = alertColors[alert.type] || alertColors.info;
                  return (
                    <div key={alert.id} className={`p-3 rounded-xl ${colors.bg} border ${colors.border} text-sm`}>
                      <p className={`font-medium ${colors.title}`}>{alert.title}</p>
                      <p className={`${colors.subtitle} text-xs mt-1`}>{alert.message}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
