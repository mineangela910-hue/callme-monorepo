import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, Tag, MapPin, Building2, Phone, Mail } from 'lucide-react';
import { api } from '../../services/api';
import DataTable from '../../components/shared/DataTable';

interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  company?: string;
  address?: string;
  city?: string;
  country?: string;
  tags: string[];
  createdAt: string;
  lead?: { status: string; score: number };
}

export default function AdminContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);

  useEffect(() => {
    loadContacts();
  }, [search]);

  const loadContacts = async () => {
    try {
      const { data } = await api.get('/contacts', { params: { search, limit: 50 } });
      setContacts(data.data || []);
    } catch {
      setContacts([
        { id: '1', firstName: 'Jean', lastName: 'Martin', phone: '+33612345678', email: 'jean@techcorp.fr', company: 'Tech Corp', city: 'Paris', country: 'France', tags: ['VIP', 'Enterprise'], createdAt: new Date().toISOString(), lead: { status: 'QUALIFIED', score: 85 } },
        { id: '2', firstName: 'Marie', lastName: 'Dupont', phone: '+33698765432', email: 'marie@startup.io', company: 'StartUp.io', city: 'Lyon', country: 'France', tags: ['Prospect'], createdAt: new Date().toISOString(), lead: { status: 'NEW', score: 45 } },
        { id: '3', firstName: 'Pierre', lastName: 'Bernard', phone: '+33655544433', email: 'pierre@bigco.com', company: 'BigCo SA', city: 'Marseille', country: 'France', tags: ['Enterprise', 'Urgent'], createdAt: new Date().toISOString(), lead: { status: 'CONTACTED', score: 72 } },
        { id: '4', firstName: 'Sophie', lastName: 'Laurent', phone: '+33677788899', email: 'sophie@design.fr', company: 'Design Studio', city: 'Bordeaux', country: 'France', tags: ['SMB'], createdAt: new Date().toISOString(), lead: { status: 'CONVERTED', score: 95 } },
        { id: '5', firstName: 'Luc', lastName: 'Moreau', phone: '+33611122233', email: 'luc@fintech.com', company: 'FinTech Pro', city: 'Nice', country: 'France', tags: ['VIP', 'Fintech'], createdAt: new Date().toISOString(), lead: { status: 'QUALIFIED', score: 88 } },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: 'contact',
      header: 'Contact',
      render: (c: Contact) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold">
            {c.firstName[0]}{c.lastName[0]}
          </div>
          <div>
            <p className="font-semibold text-gray-800">{c.firstName} {c.lastName}</p>
            <p className="text-xs text-gray-500">{c.company || 'N/A'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Telephone',
      render: (c: Contact) => (
        <span className="flex items-center gap-1.5 text-sm"><Phone size={13} className="text-gray-400" />{c.phone}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (c: Contact) => (
        <span className="flex items-center gap-1.5 text-sm"><Mail size={13} className="text-gray-400" />{c.email || '-'}</span>
      ),
    },
    {
      key: 'location',
      header: 'Localisation',
      render: (c: Contact) => (
        <span className="flex items-center gap-1.5 text-sm"><MapPin size={13} className="text-gray-400" />{c.city || '-'}, {c.country || '-'}</span>
      ),
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (c: Contact) => (
        <div className="flex gap-1 flex-wrap">
          {c.tags.map(tag => (
            <span key={tag} className="glass-badge bg-primary-50 text-primary-700 text-xs">{tag}</span>
          ))}
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      render: (c: Contact) => {
        const score = c.lead?.score || 0;
        const color = score >= 80 ? 'text-green-600 bg-green-50' : score >= 50 ? 'text-yellow-600 bg-yellow-50' : 'text-red-600 bg-red-50';
        return <span className={`glass-badge ${color} font-bold`}>{score}</span>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c: Contact) => (
        <div className="flex gap-2">
          <button onClick={() => { setEditContact(c); setShowForm(true); }} className="p-1.5 rounded-lg hover:bg-white/50 text-gray-500">
            <Edit2 size={14} />
          </button>
          <button className="p-1.5 rounded-lg hover:bg-red-50 text-red-500">
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Contacts CRM</h1>
          <p className="text-gray-500 text-sm mt-1">Gestion complete de vos contacts clients</p>
        </div>
        <button onClick={() => { setEditContact(null); setShowForm(!showForm); }} className="glass-button flex items-center gap-2">
          <Plus size={16} /> Nouveau Contact
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Contacts', value: contacts.length, icon: Building2, color: 'text-blue-600' },
          { label: 'VIP', value: contacts.filter(c => c.tags.includes('VIP')).length, icon: Tag, color: 'text-purple-600' },
          { label: 'Villes', value: new Set(contacts.map(c => c.city).filter(Boolean)).size, icon: MapPin, color: 'text-green-600' },
          { label: 'Score Moyen', value: Math.round(contacts.reduce((a, c) => a + (c.lead?.score || 0), 0) / (contacts.length || 1)), icon: Tag, color: 'text-orange-600' },
        ].map(stat => (
          <div key={stat.label} className="stat-card flex items-center gap-4">
            <div className={`p-3 rounded-xl bg-white/50 ${stat.color}`}>
              <stat.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="glass-card p-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher un contact (nom, email, entreprise, telephone)..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="glass-input pl-10"
          />
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="glass-card p-6">
          <h3 className="font-bold text-gray-800 mb-4">{editContact ? 'Modifier le Contact' : 'Nouveau Contact'}</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Prenom</label>
              <input className="glass-input mt-1" defaultValue={editContact?.firstName} placeholder="Prenom" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Nom</label>
              <input className="glass-input mt-1" defaultValue={editContact?.lastName} placeholder="Nom" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Telephone</label>
              <input className="glass-input mt-1" defaultValue={editContact?.phone} placeholder="+33..." />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Email</label>
              <input className="glass-input mt-1" defaultValue={editContact?.email} placeholder="email@example.com" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Entreprise</label>
              <input className="glass-input mt-1" defaultValue={editContact?.company} placeholder="Entreprise" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Ville</label>
              <input className="glass-input mt-1" defaultValue={editContact?.city} placeholder="Ville" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button className="glass-button">Sauvegarder</button>
            <button className="glass-button-secondary" onClick={() => setShowForm(false)}>Annuler</button>
          </div>
        </div>
      )}

      {/* Table */}
      <DataTable columns={columns} data={contacts} isLoading={loading} emptyMessage="Aucun contact trouve" />
    </div>
  );
}
