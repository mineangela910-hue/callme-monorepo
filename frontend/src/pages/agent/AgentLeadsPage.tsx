import React, { useEffect, useState } from 'react';
import { Search, Phone } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Lead, Pagination } from '../../types';

export default function AgentLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchLeads = async (page = 1) => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (search) params.set('search', search);
      const { data } = await api.get(`/leads?${params}`);
      setLeads(data.data);
      setPagination(data.pagination);
    } catch {
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, [search]);

  const columns = [
    { key: 'name', header: 'Nom', render: (l: Lead) => <span className="font-medium">{l.firstName} {l.lastName}</span> },
    { key: 'phone', header: 'Telephone', render: (l: Lead) => (
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm">{l.phone}</span>
        <button className="p-1 rounded-lg hover:bg-green-100 text-green-600 transition-colors">
          <Phone size={14} />
        </button>
      </div>
    )},
    { key: 'company', header: 'Entreprise', render: (l: Lead) => l.company || '-' },
    { key: 'status', header: 'Statut', render: (l: Lead) => <StatusBadge status={l.status} /> },
    { key: 'score', header: 'Score', render: (l: Lead) => (
      <div className="flex items-center gap-2">
        <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: `${l.score}%` }} />
        </div>
        <span className="text-xs">{l.score}</span>
      </div>
    )},
  ];

  return (
    <>
      <Header title="Mes Leads" subtitle="Prospects assignes" />
      <div className="flex-1 overflow-auto p-6">
        <div className="mb-6 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="glass-input pl-10 w-80 text-sm" />
        </div>
        <DataTable columns={columns} data={leads} pagination={pagination} onPageChange={fetchLeads} isLoading={loading} />
      </div>
    </>
  );
}
