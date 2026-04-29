import React, { useEffect, useState } from 'react';
import { Users, Phone, Megaphone, BarChart3, TrendingUp, Clock } from 'lucide-react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/shared/StatCard';
import { api } from '../../services/api';
import { DashboardStats } from '../../types';

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/reports/dashboard');
        setStats(data.data);
      } catch {
        // Fallback demo data
        setStats({
          totalAgents: 12, activeAgents: 8, totalLeads: 1250,
          totalCalls: 4523, todayCalls: 87, activeCampaigns: 3, avgCallDuration: 245,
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
    return `${m}m ${s}s`;
  };

  return (
    <>
      <Header title="Dashboard" subtitle="Vue d'ensemble de votre centre d'appels" />
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
              <StatCard title="Agents Actifs" value={`${stats?.activeAgents || 0}/${stats?.totalAgents || 0}`} icon={Users} color="green" />
              <StatCard title="Appels Aujourd'hui" value={stats?.todayCalls || 0} icon={Phone} color="blue" trend={{ value: 12, isPositive: true }} />
              <StatCard title="Total Appels" value={stats?.totalCalls || 0} icon={TrendingUp} color="purple" />
              <StatCard title="Total Leads" value={stats?.totalLeads || 0} icon={BarChart3} color="orange" />
              <StatCard title="Campagnes Actives" value={stats?.activeCampaigns || 0} icon={Megaphone} color="green" />
              <StatCard title="Duree Moy." value={formatDuration(stats?.avgCallDuration || 0)} icon={Clock} color="blue" />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="glass-card p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Actions Rapides</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button className="glass-button text-sm">+ Nouvel Agent</button>
                  <button className="glass-button text-sm">+ Nouvelle Campagne</button>
                  <button className="glass-button-secondary text-sm">Importer Leads</button>
                  <button className="glass-button-secondary text-sm">Voir Rapports</button>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">Activite Recente</h3>
                <div className="space-y-3">
                  {[
                    { text: 'Campagne "Prospection Q2" demarree', time: 'Il y a 2h' },
                    { text: '3 nouveaux leads importes', time: 'Il y a 4h' },
                    { text: 'Agent Marc Dupont connecte', time: 'Il y a 5h' },
                    { text: 'Rapport mensuel genere', time: 'Hier' },
                  ].map((activity, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-white/10 last:border-0">
                      <p className="text-sm text-gray-700">{activity.text}</p>
                      <span className="text-xs text-gray-400 whitespace-nowrap ml-3">{activity.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Performance Overview */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Performance du Centre</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-green-50 to-green-100/50">
                  <p className="text-3xl font-bold text-green-600">92%</p>
                  <p className="text-sm text-gray-600 mt-1">Taux de Reponse</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100/50">
                  <p className="text-3xl font-bold text-blue-600">4.2/5</p>
                  <p className="text-sm text-gray-600 mt-1">Satisfaction</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-purple-50 to-purple-100/50">
                  <p className="text-3xl font-bold text-purple-600">67%</p>
                  <p className="text-sm text-gray-600 mt-1">Conversion</p>
                </div>
                <div className="text-center p-4 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100/50">
                  <p className="text-3xl font-bold text-primary-600">3m 28s</p>
                  <p className="text-sm text-gray-600 mt-1">Temps Moyen</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
