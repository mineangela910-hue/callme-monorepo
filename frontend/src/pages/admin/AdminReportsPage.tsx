import React, { useEffect, useState } from 'react';
import Header from '../../components/layout/Header';
import StatCard from '../../components/shared/StatCard';
import { Users, Phone, Clock, TrendingUp } from 'lucide-react';
import { api } from '../../services/api';

interface AgentStat {
  id: string;
  firstName: string;
  lastName: string;
  status: string;
  totalCalls: number;
  avgDuration: number;
}

export default function AdminReportsPage() {
  const [agentStats, setAgentStats] = useState<AgentStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const { data } = await api.get('/reports/agents');
        setAgentStats(data.data);
      } catch {
        setAgentStats([]);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  return (
    <>
      <Header title="Rapports & Analytics" subtitle="Performance detaillee du centre d'appels" />
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <StatCard title="Taux de Reponse" value="92%" icon={Phone} color="green" />
          <StatCard title="Satisfaction Client" value="4.2/5" icon={TrendingUp} color="blue" />
          <StatCard title="Agents Actifs" value="8" icon={Users} color="purple" />
          <StatCard title="Temps Moyen" value="3m 28s" icon={Clock} color="orange" />
        </div>

        <div className="glass-card p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Performance par Agent</h3>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/20">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Agent</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Statut</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total Appels</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Duree Moy.</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Performance</th>
                  </tr>
                </thead>
                <tbody>
                  {agentStats.map((agent) => (
                    <tr key={agent.id} className="border-b border-white/10 hover:bg-white/20">
                      <td className="px-4 py-3 text-sm font-medium text-gray-800">{agent.firstName} {agent.lastName}</td>
                      <td className="px-4 py-3"><span className={`glass-badge ${agent.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{agent.status}</span></td>
                      <td className="px-4 py-3 text-sm text-gray-700">{agent.totalCalls}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{Math.floor(agent.avgDuration / 60)}m {agent.avgDuration % 60}s</td>
                      <td className="px-4 py-3">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: `${Math.min(100, agent.totalCalls * 5)}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {agentStats.length === 0 && (
                    <tr><td colSpan={5} className="text-center py-8 text-gray-400">Aucune donnee agent</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
