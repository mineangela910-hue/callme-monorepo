import React, { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Campaign, Pagination } from '../../types';

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newCampaign, setNewCampaign] = useState({ name: '', description: '', type: 'MANUAL' as string });

  const fetchCampaigns = async (page = 1) => {
    try {
      const { data } = await api.get(`/campaigns?page=${page}`);
      setCampaigns(data.data);
      setPagination(data.pagination);
    } catch {
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCampaigns(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/campaigns', newCampaign);
      setShowCreate(false);
      setNewCampaign({ name: '', description: '', type: 'MANUAL' });
      fetchCampaigns();
    } catch { /* handled */ }
  };

  const columns = [
    { key: 'name', header: 'Nom', render: (c: Campaign) => <span className="font-semibold text-gray-800">{c.name}</span> },
    { key: 'type', header: 'Type', render: (c: Campaign) => <StatusBadge status={c.type} /> },
    { key: 'status', header: 'Statut', render: (c: Campaign) => <StatusBadge status={c.status} /> },
    { key: 'agents', header: 'Agents', render: (c: Campaign) => c._count?.agents || 0 },
    { key: 'calls', header: 'Appels', render: (c: Campaign) => c._count?.calls || 0 },
    { key: 'createdAt', header: 'Creee le', render: (c: Campaign) => new Date(c.createdAt).toLocaleDateString('fr-FR') },
  ];

  return (
    <>
      <Header title="Campagnes" subtitle="Gestion des campagnes d'appels" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Rechercher une campagne..." className="glass-input pl-10 w-80 text-sm" />
          </div>
          <button onClick={() => setShowCreate(!showCreate)} className="glass-button flex items-center gap-2 text-sm"><Plus size={16} /> Nouvelle Campagne</button>
        </div>

        {showCreate && (
          <div className="glass-card p-6 mb-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Nouvelle Campagne</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input placeholder="Nom de la campagne" value={newCampaign.name} onChange={e => setNewCampaign(p => ({ ...p, name: e.target.value }))} className="glass-input" required />
              <input placeholder="Description" value={newCampaign.description} onChange={e => setNewCampaign(p => ({ ...p, description: e.target.value }))} className="glass-input" />
              <select value={newCampaign.type} onChange={e => setNewCampaign(p => ({ ...p, type: e.target.value }))} className="glass-input">
                <option value="MANUAL">Manuel</option>
                <option value="PREVIEW">Preview</option>
                <option value="PROGRESSIVE">Progressif</option>
                <option value="PREDICTIVE">Predictif</option>
              </select>
              <div className="md:col-span-3 flex gap-3">
                <button type="submit" className="glass-button text-sm">Creer</button>
                <button type="button" onClick={() => setShowCreate(false)} className="glass-button-secondary text-sm">Annuler</button>
              </div>
            </form>
          </div>
        )}

        <DataTable columns={columns} data={campaigns} pagination={pagination} onPageChange={fetchCampaigns} isLoading={loading} emptyMessage="Aucune campagne" />
      </div>
    </>
  );
}
