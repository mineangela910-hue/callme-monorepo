import React, { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Call, Pagination } from '../../types';

export default function AgentCallsPage() {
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
      <Phone size={14} className={c.direction === 'INBOUND' ? 'text-green-500 rotate-[135deg]' : 'text-blue-500 -rotate-45'} />
    ), className: 'w-8' },
    { key: 'phoneNumber', header: 'Numero', render: (c: Call) => <span className="font-mono text-sm">{c.phoneNumber}</span> },
    { key: 'lead', header: 'Lead', render: (c: Call) => c.lead ? `${c.lead.firstName} ${c.lead.lastName}` : '-' },
    { key: 'status', header: 'Statut', render: (c: Call) => <StatusBadge status={c.status} /> },
    { key: 'duration', header: 'Duree', render: (c: Call) => formatDuration(c.duration) },
    { key: 'startedAt', header: 'Date', render: (c: Call) => new Date(c.startedAt).toLocaleString('fr-FR') },
  ];

  return (
    <>
      <Header title="Mes Appels" subtitle="Historique de vos appels" />
      <div className="flex-1 overflow-auto p-6">
        <DataTable columns={columns} data={calls} pagination={pagination} onPageChange={fetchCalls} isLoading={loading} />
      </div>
    </>
  );
}
