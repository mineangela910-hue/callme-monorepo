import React, { useEffect, useState } from 'react';
import { Search, Phone } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Call, Pagination } from '../../types';

export default function AdminCallsPage() {
  const [calls, setCalls] = useState<Call[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const fetchCalls = async (page = 1) => {
    try {
      const { data } = await api.get(`/calls?page=${page}`);
      setCalls(data.data);
      setPagination(data.pagination);
    } catch {
      setCalls([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCalls(); }, []);

  const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const columns = [
    { key: 'direction', header: '', render: (c: Call) => (
      <Phone size={16} className={c.direction === 'INBOUND' ? 'text-green-500 rotate-[135deg]' : 'text-blue-500 -rotate-45'} />
    ), className: 'w-8' },
    { key: 'phoneNumber', header: 'Numero', render: (c: Call) => <span className="font-mono text-sm">{c.phoneNumber}</span> },
    { key: 'lead', header: 'Lead', render: (c: Call) => c.lead ? `${c.lead.firstName} ${c.lead.lastName}` : '-' },
    { key: 'agent', header: 'Agent', render: (c: Call) => c.agent ? `${c.agent.firstName} ${c.agent.lastName}` : '-' },
    { key: 'status', header: 'Statut', render: (c: Call) => <StatusBadge status={c.status} /> },
    { key: 'duration', header: 'Duree', render: (c: Call) => formatDuration(c.duration) },
    { key: 'campaign', header: 'Campagne', render: (c: Call) => c.campaign?.name || '-' },
    { key: 'startedAt', header: 'Date', render: (c: Call) => new Date(c.startedAt).toLocaleString('fr-FR') },
  ];

  return (
    <>
      <Header title="Historique Appels" subtitle="Tous les appels du centre" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Rechercher par numero..." className="glass-input pl-10 w-80 text-sm" />
          </div>
        </div>

        <DataTable columns={columns} data={calls} pagination={pagination} onPageChange={fetchCalls} isLoading={loading} emptyMessage="Aucun appel" />
      </div>
    </>
  );
}
