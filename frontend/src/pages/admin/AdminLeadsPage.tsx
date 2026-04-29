import React, { useEffect, useState } from 'react';
import { UserPlus, Search, Upload } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Lead, Pagination } from '../../types';

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newLead, setNewLead] = useState({ firstName: '', lastName: '', phone: '', email: '', company: '' });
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/leads', newLead);
      setShowCreate(false);
      setNewLead({ firstName: '', lastName: '', phone: '', email: '', company: '' });
      fetchLeads();
    } catch { /* handled */ }
  };

  const columns = [
    { key: 'name', header: 'Nom', render: (l: Lead) => <span className="font-medium">{l.firstName} {l.lastName}</span> },
    { key: 'phone', header: 'Telephone' },
    { key: 'email', header: 'Email', render: (l: Lead) => l.email || '-' },
    { key: 'company', header: 'Entreprise', render: (l: Lead) => l.company || '-' },
    { key: 'status', header: 'Statut', render: (l: Lead) => <StatusBadge status={l.status} /> },
    { key: 'score', header: 'Score', render: (l: Lead) => (
      <div className="flex items-center gap-2">
        <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary-400 to-primary-600 rounded-full" style={{ width: `${l.score}%` }} />
        </div>
        <span className="text-xs font-medium text-gray-600">{l.score}</span>
      </div>
    )},
    { key: 'calls', header: 'Appels', render: (l: Lead) => l._count?.calls || 0 },
  ];

  return (
    <>
      <Header title="Leads & CRM" subtitle="Gestion des prospects et contacts" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un lead..." className="glass-input pl-10 w-80 text-sm" />
          </div>
          <div className="flex gap-3">
            <button className="glass-button-secondary flex items-center gap-2 text-sm"><Upload size={16} /> Importer</button>
            <button onClick={() => setShowCreate(!showCreate)} className="glass-button flex items-center gap-2 text-sm"><UserPlus size={16} /> Ajouter</button>
          </div>
        </div>

        {showCreate && (
          <div className="glass-card p-6 mb-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Nouveau Lead</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input placeholder="Prenom" value={newLead.firstName} onChange={e => setNewLead(p => ({ ...p, firstName: e.target.value }))} className="glass-input" required />
              <input placeholder="Nom" value={newLead.lastName} onChange={e => setNewLead(p => ({ ...p, lastName: e.target.value }))} className="glass-input" required />
              <input placeholder="Telephone" value={newLead.phone} onChange={e => setNewLead(p => ({ ...p, phone: e.target.value }))} className="glass-input" required />
              <input type="email" placeholder="Email" value={newLead.email} onChange={e => setNewLead(p => ({ ...p, email: e.target.value }))} className="glass-input" />
              <input placeholder="Entreprise" value={newLead.company} onChange={e => setNewLead(p => ({ ...p, company: e.target.value }))} className="glass-input" />
              <div className="flex gap-3 items-end">
                <button type="submit" className="glass-button text-sm">Creer</button>
                <button type="button" onClick={() => setShowCreate(false)} className="glass-button-secondary text-sm">Annuler</button>
              </div>
            </form>
          </div>
        )}

        <DataTable columns={columns} data={leads} pagination={pagination} onPageChange={fetchLeads} isLoading={loading} emptyMessage="Aucun lead" />
      </div>
    </>
  );
}
