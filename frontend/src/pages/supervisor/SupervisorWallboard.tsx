import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Phone, Users, Clock, TrendingUp, Activity, Headphones,
  PhoneIncoming, PhoneOutgoing, AlertTriangle, Pause, BarChart3,
} from 'lucide-react';
import Header from '../../components/layout/Header';
import KpiCard from '../../components/ui/KpiCard';
import { StaggerContainer, StaggerItem } from '../../components/ui/PageTransition';
import { useSocketStore } from '../../store/socketStore';

export default function SupervisorWallboard() {
  const realtimeAgents = useSocketStore(s => s.realtimeAgents);
  const queueItems = useSocketStore(s => s.queueItems);
  const connected = useSocketStore(s => s.connected);

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const agentsByStatus = {
    available: realtimeAgents.filter(a => a.status === 'AVAILABLE').length || 3,
    onCall: realtimeAgents.filter(a => a.status === 'ON_CALL').length || 5,
    pause: realtimeAgents.filter(a => a.status === 'BREAK').length || 1,
    afterCall: realtimeAgents.filter(a => a.status === 'AFTER_CALL').length || 2,
    offline: realtimeAgents.filter(a => a.status === 'OFFLINE').length || 1,
  };

  const totalAgents = Object.values(agentsByStatus).reduce((a, b) => a + b, 0);
  const activeAgents = totalAgents - agentsByStatus.offline;

  const demoAgents = realtimeAgents.length > 0 ? realtimeAgents : [
    { userId: '1', firstName: 'Marc', lastName: 'Dupont', status: 'ON_CALL' as const, callDuration: 185, sentiment: 0.78 },
    { userId: '2', firstName: 'Sophie', lastName: 'Martin', status: 'ON_CALL' as const, callDuration: 92, sentiment: 0.85 },
    { userId: '3', firstName: 'Lucas', lastName: 'Bernard', status: 'AVAILABLE' as const, sentiment: undefined },
    { userId: '4', firstName: 'Emma', lastName: 'Petit', status: 'ON_CALL' as const, callDuration: 240, sentiment: 0.62 },
    { userId: '5', firstName: 'Thomas', lastName: 'Roux', status: 'BREAK' as const, sentiment: undefined },
    { userId: '6', firstName: 'Julie', lastName: 'Moreau', status: 'ON_CALL' as const, callDuration: 45, sentiment: 0.91 },
    { userId: '7', firstName: 'Antoine', lastName: 'Garcia', status: 'AVAILABLE' as const, sentiment: undefined },
    { userId: '8', firstName: 'Lea', lastName: 'Lefebvre', status: 'ON_CALL' as const, callDuration: 310, sentiment: 0.55 },
    { userId: '9', firstName: 'Hugo', lastName: 'Simon', status: 'AFTER_CALL' as const, sentiment: undefined },
    { userId: '10', firstName: 'Clara', lastName: 'Laurent', status: 'AVAILABLE' as const, sentiment: undefined },
    { userId: '11', firstName: 'Nathan', lastName: 'Michel', status: 'OFFLINE' as const, sentiment: undefined },
    { userId: '12', firstName: 'Camille', lastName: 'Leroy', status: 'ON_CALL' as const, callDuration: 78, sentiment: 0.73 },
  ];

  const statusConfig: Record<string, { color: string; bg: string; label: string }> = {
    AVAILABLE: { color: 'text-emerald-500', bg: 'bg-emerald-500', label: 'Disponible' },
    ON_CALL: { color: 'text-blue-500', bg: 'bg-blue-500', label: 'En Appel' },
    BREAK: { color: 'text-amber-500', bg: 'bg-amber-500', label: 'En Pause' },
    AFTER_CALL: { color: 'text-purple-500', bg: 'bg-purple-500', label: 'Post-Appel' },
    OFFLINE: { color: 'text-gray-400', bg: 'bg-gray-400', label: 'Hors ligne' },
  };

  const formatCallDuration = (s?: number) => {
    if (!s) return '—';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const getSentimentColor = (s?: number) => {
    if (!s) return '';
    if (s >= 0.7) return 'text-emerald-500';
    if (s >= 0.4) return 'text-amber-500';
    return 'text-red-500';
  };

  return (
    <>
      <Header
        title="Wallboard"
        subtitle={`Supervision en temps reel — ${now.toLocaleTimeString('fr-FR')}`}
        actions={
          <div className="flex items-center gap-1.5 text-xs">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-red-500'}`} />
            <span style={{ color: connected ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {connected ? 'WebSocket actif' : 'Hors ligne'}
            </span>
          </div>
        }
      />
      <div className="flex-1 overflow-auto p-6">
        <StaggerContainer>
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
            <KpiCard title="Agents Actifs" value={`${activeAgents}/${totalAgents}`} icon={Users} variant="gradient" delay={0} />
            <KpiCard title="En Appel" value={agentsByStatus.onCall} icon={Phone} variant="gradient" delay={0.05} />
            <KpiCard title="File d'attente" value={queueItems.length || 2} icon={PhoneIncoming} variant="glass" delay={0.1} />
            <KpiCard title="Taux Reponse" value="94%" icon={TrendingUp} variant="glass" delay={0.15} trend={{ value: 3.2, isPositive: true }} />
            <KpiCard title="Duree Moy." value="03:45" icon={Clock} variant="glass" delay={0.2} />
            <KpiCard title="Conversion" value="18%" icon={BarChart3} variant="glass" delay={0.25} trend={{ value: 1.5, isPositive: true }} />
          </div>

          {/* Agent Status Distribution */}
          <StaggerItem>
            <div className="glass-card p-4 mb-6">
              <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Distribution des agents</h3>
              <div className="flex gap-1 h-3 rounded-full overflow-hidden mb-3">
                {[
                  { count: agentsByStatus.onCall, color: 'bg-blue-500' },
                  { count: agentsByStatus.available, color: 'bg-emerald-500' },
                  { count: agentsByStatus.afterCall, color: 'bg-purple-500' },
                  { count: agentsByStatus.pause, color: 'bg-amber-500' },
                  { count: agentsByStatus.offline, color: 'bg-gray-300' },
                ].map((s, i) => (
                  <motion.div
                    key={i}
                    className={`${s.color} rounded-full`}
                    initial={{ width: 0 }}
                    animate={{ width: `${(s.count / totalAgents) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.3 + i * 0.1 }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                {Object.entries(statusConfig).map(([key, cfg]) => {
                  const statusToKey: Record<string, keyof typeof agentsByStatus> = {
                    AVAILABLE: 'available', ON_CALL: 'onCall', BREAK: 'pause', AFTER_CALL: 'afterCall', OFFLINE: 'offline',
                  };
                  return (
                    <div key={key} className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${cfg.bg}`} />
                      <span style={{ color: 'var(--text-secondary)' }}>{cfg.label}</span>
                      <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        {agentsByStatus[statusToKey[key]] || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </StaggerItem>

          {/* Agent Grid */}
          <StaggerItem>
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Agents en temps reel</h3>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{demoAgents.length} agents</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {demoAgents.map((agent, i) => {
                  const cfg = statusConfig[agent.status] || statusConfig.OFFLINE;
                  return (
                    <motion.div
                      key={agent.userId}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + i * 0.04 }}
                      className="glass-card p-3 flex items-center gap-3 glass-card-hover"
                    >
                      <div className="relative flex-shrink-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
                          {agent.firstName[0]}{agent.lastName[0]}
                        </div>
                        <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 ${cfg.bg}`} style={{ borderColor: 'var(--bg-card-solid)' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {agent.firstName} {agent.lastName}
                        </p>
                        <p className={`text-[10px] font-medium ${cfg.color}`}>{cfg.label}</p>
                      </div>
                      <div className="text-right">
                        {agent.status === 'ON_CALL' && (
                          <>
                            <p className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
                              {formatCallDuration(agent.callDuration)}
                            </p>
                            {agent.sentiment !== undefined && (
                              <p className={`text-[10px] font-medium ${getSentimentColor(agent.sentiment)}`}>
                                {(agent.sentiment * 100).toFixed(0)}%
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </StaggerItem>

          {/* Queue Items */}
          {(queueItems.length > 0) && (
            <StaggerItem>
              <div className="glass-card p-4 mt-4">
                <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
                  <PhoneIncoming size={14} className="inline mr-1.5 text-primary-500" />
                  File d'attente
                </h3>
                <div className="space-y-2">
                  {queueItems.map(item => (
                    <div key={item.callId} className="flex items-center justify-between p-2.5 rounded-lg" style={{ background: 'var(--bg-card)' }}>
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-primary-500" />
                        <span className="text-xs font-mono" style={{ color: 'var(--text-primary)' }}>{item.phoneNumber}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.waitTime}s</span>
                        {item.waitTime > 30 && <AlertTriangle size={12} className="text-amber-500" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </StaggerItem>
          )}
        </StaggerContainer>
      </div>
    </>
  );
}
