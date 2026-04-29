import React, { useEffect, useState } from 'react';
import { UserPlus, Search } from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { api } from '../../services/api';
import { Pagination } from '../../types';

interface UserItem {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  extension?: string;
  lastLoginAt?: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', password: '', firstName: '', lastName: '', role: 'AGENT' as string, extension: '' });

  const fetchUsers = async (page = 1) => {
    try {
      const { data } = await api.get(`/users?page=${page}`);
      setUsers(data.data);
      setPagination(data.pagination);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', newUser);
      setShowCreate(false);
      setNewUser({ email: '', password: '', firstName: '', lastName: '', role: 'AGENT', extension: '' });
      fetchUsers();
    } catch { /* handled by interceptor */ }
  };

  const columns = [
    { key: 'name', header: 'Nom', render: (u: UserItem) => <span className="font-medium">{u.firstName} {u.lastName}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (u: UserItem) => <StatusBadge status={u.role} /> },
    { key: 'status', header: 'Statut', render: (u: UserItem) => <StatusBadge status={u.status} /> },
    { key: 'extension', header: 'Extension', render: (u: UserItem) => u.extension || '-' },
    { key: 'createdAt', header: 'Cree le', render: (u: UserItem) => new Date(u.createdAt).toLocaleDateString('fr-FR') },
  ];

  return (
    <>
      <Header title="Utilisateurs" subtitle="Gestion des agents, superviseurs et administrateurs" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Rechercher un utilisateur..." className="glass-input pl-10 w-80 text-sm" />
          </div>
          <button onClick={() => setShowCreate(!showCreate)} className="glass-button flex items-center gap-2 text-sm">
            <UserPlus size={16} /> Ajouter
          </button>
        </div>

        {showCreate && (
          <div className="glass-card p-6 mb-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Nouvel Utilisateur</h3>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input name="firstName" placeholder="Prenom" value={newUser.firstName} onChange={e => setNewUser(p => ({ ...p, firstName: e.target.value }))} className="glass-input" required />
              <input name="lastName" placeholder="Nom" value={newUser.lastName} onChange={e => setNewUser(p => ({ ...p, lastName: e.target.value }))} className="glass-input" required />
              <input name="email" type="email" placeholder="Email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} className="glass-input" required />
              <input name="password" type="password" placeholder="Mot de passe" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} className="glass-input" required />
              <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))} className="glass-input">
                <option value="AGENT">Agent</option>
                <option value="SUPERVISOR">Superviseur</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
              </select>
              <input name="extension" placeholder="Extension (optionnel)" value={newUser.extension} onChange={e => setNewUser(p => ({ ...p, extension: e.target.value }))} className="glass-input" />
              <div className="md:col-span-3 flex gap-3">
                <button type="submit" className="glass-button text-sm">Creer</button>
                <button type="button" onClick={() => setShowCreate(false)} className="glass-button-secondary text-sm">Annuler</button>
              </div>
            </form>
          </div>
        )}

        <DataTable columns={columns} data={users} pagination={pagination} onPageChange={fetchUsers} isLoading={loading} emptyMessage="Aucun utilisateur" />
      </div>
    </>
  );
}
