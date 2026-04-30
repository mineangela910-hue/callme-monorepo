import React, { useEffect, useState } from 'react';
import { Users, Phone, Megaphone, TrendingUp, Clock, BarChart3, ArrowRight, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts';
import Header from '../../components/layout/Header';
import KpiCard from '../../components/ui/KpiCard';
import { StaggerContainer, StaggerItem } from '../../components/ui/PageTransition';
import { api } from '../../services/api';
import { DashboardStats } from '../../types';

const performanceData = [
  { time: '08h', appels: 12, repondus: 10 },
  { time: '09h', appels: 28, repondus: 24 },
  { time: '10h', appels: 45, repondus: 38 },
  { time: '11h', appels: 52, repondus: 44 },
  { time: '12h', appels: 30, repondus: 25 },
  { time: '13h', appels: 18, repondus: 15 },
  { time: '14h', appels: 48, repondus: 42 },
  { time: '15h', appels: 55, repondus: 48 },
  { time: '16h', appels: 42, repondus: 36 },
  { time: '17h', appels: 35, repondus: 30 },
];

const distributionData = [
  { name: 'Repondus', value: 67, fill: '#f97316' },
  { name: 'Manques', value: 21, fill: '#fdba74' },
  { name: 'En attente', value: 12, fill: '#ffedd5' },
];

const liveActivityData = [
  { t: '1m', calls: 22 },
  { t: '2m', calls: 18 },
  { t: '3m', calls: 30 },
  { t: '4m', calls: 25 },
  { t: '5m', calls: 35 },
  { t: '6m', calls: 42 },
  { t: '7m', calls: 38 },
  { t: '8m', calls: 45 },
  { t: '9m', calls: 40 },
  { t: '10m', calls: 35 },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/reports/dashboard');
        setStats(data.data);
      } catch {
        setStats({
          totalAgents: 12, activeAgents: 8, totalLeads: 1250,
          totalCalls: 4523, todayCalls: 87, activeCampaigns: 3, avgCallDuration: 225,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <>
        <Header title="Dashboard" subtitle="Vue d'ensemble de votre centre d'appels" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </>
    );
  }

  return (
    <>
      <Header
        title="Dashboard"
        subtitle="Vue d'ensemble de votre centre d'appels"
        actions={
          <button className="glass-button text-xs flex items-center gap-1.5">
            Nouvelle Campagne <ArrowRight size={14} />
          </button>
        }
      />
      <div className="flex-1 overflow-auto p-6">
        <StaggerContainer>
          {/* Top KPI Row — Gradient Cards (matching mockup) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <KpiCard
              title="Agents Actifs"
              value={`${stats?.activeAgents || 0} / ${stats?.totalAgents || 0}`}
              icon={Users}
              trend={{ value: 8.3, isPositive: true }}
              variant="gradient"
              delay={0}
            />
            <KpiCard
              title="Appels Aujourd'hui"
              value={stats?.todayCalls || 0}
              icon={Phone}
              trend={{ value: 12.5, isPositive: true }}
              variant="gradient"
              delay={0.1}
            />
            <KpiCard
              title="Campagnes Actives"
              value={stats?.activeCampaigns || 0}
              icon={Megaphone}
              variant="gradient"
              delay={0.2}
            />
          </div>

          {/* Secondary KPIs — Glass Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StaggerItem>
              <KpiCard title="Taux de Reponse" value="92%" icon={TrendingUp} variant="glass" trend={{ value: 5.7, isPositive: true }} />
            </StaggerItem>
            <StaggerItem>
              <KpiCard title="Duree Moyenne" value={formatDuration(stats?.avgCallDuration || 0)} icon={Clock} variant="glass" trend={{ value: 2.1, isPositive: false }} />
            </StaggerItem>
            <StaggerItem>
              <KpiCard title="Total Appels" value={stats?.totalCalls?.toLocaleString() || '0'} icon={BarChart3} variant="glass" />
            </StaggerItem>
            <StaggerItem>
              <KpiCard title="Total Leads" value={stats?.totalLeads?.toLocaleString() || '0'} icon={Users} variant="glass" />
            </StaggerItem>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
            {/* Performance Chart */}
            <StaggerItem className="lg:col-span-1">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Performance</h3>
                  <span className="text-xs px-2 py-1 rounded-lg" style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}>Aujourd'hui</span>
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={performanceData}>
                    <defs>
                      <linearGradient id="colorAppels" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-card-solid)', border: '1px solid var(--border-color)', borderRadius: 12, fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="appels" stroke="#f97316" strokeWidth={2} fill="url(#colorAppels)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </StaggerItem>

            {/* Distribution Chart */}
            <StaggerItem className="lg:col-span-1">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Repartition</h3>
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={distributionData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-card-solid)', border: '1px solid var(--border-color)', borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {distributionData.map((entry, i) => (
                        <motion.rect key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </StaggerItem>

            {/* Live Activity */}
            <StaggerItem className="lg:col-span-1">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Activite Live</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="status-online" />
                    <span className="text-xs font-medium text-emerald-600">En direct</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={liveActivityData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                    <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <YAxis tick={{ fontSize: 10 }} stroke="var(--text-muted)" />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-card-solid)', border: '1px solid var(--border-color)', borderRadius: 12, fontSize: 12 }}
                    />
                    <Line type="monotone" dataKey="calls" stroke="#f97316" strokeWidth={2} dot={{ r: 3, fill: '#f97316' }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </StaggerItem>
          </div>

          {/* Bottom Row — Quick Actions + Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <StaggerItem>
              <div className="glass-card p-5">
                <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Actions Rapides</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button className="glass-button text-xs py-2.5">+ Nouvel Agent</button>
                  <button className="glass-button text-xs py-2.5">+ Nouvelle Campagne</button>
                  <button className="glass-button-secondary text-xs py-2.5">Importer Leads</button>
                  <button className="glass-button-secondary text-xs py-2.5">Voir Rapports</button>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="glass-card p-5">
                <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Activite Recente</h3>
                <div className="space-y-2.5">
                  {[
                    { text: 'Nouvelle campagne lancee', time: 'Il y a 2h', icon: Megaphone },
                    { text: '3 nouveaux leads importes', time: 'Il y a 4h', icon: Users },
                    { text: 'Agent Marc connecte', time: 'Il y a 5h', icon: Activity },
                    { text: 'Rapport mensuel genere', time: 'Hier', icon: BarChart3 },
                  ].map((activity, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + i * 0.08 }}
                      className="flex items-center gap-3 py-2 border-b last:border-0"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <div className="p-1.5 rounded-lg bg-primary-50">
                        <activity.icon size={14} className="text-primary-500" />
                      </div>
                      <p className="text-xs flex-1" style={{ color: 'var(--text-primary)' }}>{activity.text}</p>
                      <span className="text-[10px] whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{activity.time}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </StaggerItem>
          </div>
        </StaggerContainer>
      </div>
    </>
  );
}
