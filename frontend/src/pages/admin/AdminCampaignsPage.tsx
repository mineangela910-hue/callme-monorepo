import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Upload, Clock, RefreshCw, Users, ChevronDown,
  Play, Pause, Square, Eye, X, FileText, Calendar,
} from 'lucide-react';
import Header from '../../components/layout/Header';
import DataTable from '../../components/shared/DataTable';
import StatusBadge from '../../components/shared/StatusBadge';
import { StaggerContainer, StaggerItem } from '../../components/ui/PageTransition';
import { api } from '../../services/api';
import { Campaign, Pagination } from '../../types';

interface CampaignForm {
  name: string;
  description: string;
  type: string;
  startTime: string;
  endTime: string;
  maxRetries: number;
  retryDelay: number;
  workDays: string[];
}

const WORK_DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export default function AdminCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderStep, setBuilderStep] = useState(0);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [form, setForm] = useState<CampaignForm>({
    name: '', description: '', type: 'PROGRESSIVE',
    startTime: '09:00', endTime: '18:00',
    maxRetries: 3, retryDelay: 30,
    workDays: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'],
  });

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

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rows = text.split('\n').slice(0, 6).map(row => row.split(',').map(c => c.trim()));
      setCsvPreview(rows);
    };
    reader.readAsText(file);
  };

  const handleCreate = async () => {
    try {
      await api.post('/campaigns', {
        name: form.name,
        description: form.description,
        type: form.type,
      });
      setShowBuilder(false);
      setBuilderStep(0);
      setForm({
        name: '', description: '', type: 'PROGRESSIVE',
        startTime: '09:00', endTime: '18:00',
        maxRetries: 3, retryDelay: 30,
        workDays: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'],
      });
      setCsvFile(null);
      setCsvPreview([]);
      fetchCampaigns();
    } catch { /* handled */ }
  };

  const builderSteps = ['Informations', 'Leads CSV', 'Horaires & Retry', 'Equipe', 'Preview'];

  const columns = [
    { key: 'name', header: 'Nom', render: (c: Campaign) => (
      <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{c.name}</span>
    ) },
    { key: 'type', header: 'Type', render: (c: Campaign) => <StatusBadge status={c.type} /> },
    { key: 'status', header: 'Statut', render: (c: Campaign) => <StatusBadge status={c.status} /> },
    { key: 'agents', header: 'Agents', render: (c: Campaign) => (
      <span style={{ color: 'var(--text-primary)' }}>{c._count?.agents || 0}</span>
    ) },
    { key: 'calls', header: 'Appels', render: (c: Campaign) => (
      <span style={{ color: 'var(--text-primary)' }}>{c._count?.calls || 0}</span>
    ) },
    { key: 'createdAt', header: 'Creee le', render: (c: Campaign) => (
      <span style={{ color: 'var(--text-secondary)' }}>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</span>
    ) },
    { key: 'actions', header: '', render: (c: Campaign) => (
      <div className="flex gap-1">
        <button className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-500" title="Demarrer"><Play size={14} /></button>
        <button className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500" title="Pause"><Pause size={14} /></button>
        <button className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Arreter"><Square size={14} /></button>
      </div>
    ) },
  ];

  return (
    <>
      <Header
        title="Campagnes"
        subtitle="Gestion des campagnes d'appels"
        actions={
          <button onClick={() => setShowBuilder(true)} className="glass-button text-xs flex items-center gap-1.5">
            <Plus size={14} /> Nouvelle Campagne
          </button>
        }
      />
      <div className="flex-1 overflow-auto p-6">
        <StaggerContainer>
          {/* Quick Stats */}
          <StaggerItem>
            <div className="grid grid-cols-4 gap-3 mb-6">
              {[
                { label: 'Actives', value: campaigns.filter(c => c.status === 'ACTIVE').length, color: 'text-emerald-500' },
                { label: 'En pause', value: campaigns.filter(c => c.status === 'PAUSED').length, color: 'text-amber-500' },
                { label: 'Terminees', value: campaigns.filter(c => c.status === 'COMPLETED').length, color: 'text-blue-500' },
                { label: 'Total', value: campaigns.length, color: 'gradient-text' },
              ].map(stat => (
                <div key={stat.label} className="glass-card p-3 text-center">
                  <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
                </div>
              ))}
            </div>
          </StaggerItem>

          {/* Search */}
          <StaggerItem>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative flex-1 max-w-sm">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input type="text" placeholder="Rechercher une campagne..." className="glass-input pl-9 text-xs" />
              </div>
            </div>
          </StaggerItem>

          {/* Data Table */}
          <StaggerItem>
            <DataTable columns={columns} data={campaigns} pagination={pagination} onPageChange={fetchCampaigns} isLoading={loading} emptyMessage="Aucune campagne" />
          </StaggerItem>
        </StaggerContainer>

        {/* Campaign Builder Modal */}
        <AnimatePresence>
          {showBuilder && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="glass-card-solid p-6 w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Nouvelle Campagne</h3>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Etape {builderStep + 1} / {builderSteps.length}</p>
                  </div>
                  <button onClick={() => setShowBuilder(false)} className="p-2 rounded-lg hover:bg-red-50/50">
                    <X size={18} style={{ color: 'var(--text-secondary)' }} />
                  </button>
                </div>

                {/* Stepper */}
                <div className="flex items-center gap-1 mb-6">
                  {builderSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      <button
                        onClick={() => setBuilderStep(i)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          i === builderStep ? 'text-white' : ''
                        }`}
                        style={i === builderStep
                          ? { background: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))' }
                          : { color: i < builderStep ? 'var(--color-primary)' : 'var(--text-muted)', background: 'var(--bg-card)' }
                        }
                      >
                        {step}
                      </button>
                      {i < builderSteps.length - 1 && (
                        <div className="w-6 h-px" style={{ background: 'var(--border-color)' }} />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Step Content */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={builderStep}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.2 }}
                  >
                    {builderStep === 0 && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Nom de la campagne</label>
                          <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="glass-input" placeholder="Ex: Prospection Q2 2025" required />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Description</label>
                          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="glass-input" rows={3} placeholder="Description de la campagne..." />
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Type de dialer</label>
                          <div className="grid grid-cols-2 gap-2">
                            {['MANUAL', 'PREVIEW', 'PROGRESSIVE', 'PREDICTIVE'].map(type => (
                              <button
                                key={type}
                                onClick={() => setForm(p => ({ ...p, type }))}
                                className={`p-3 rounded-xl text-xs font-medium text-left border transition-all ${form.type === type ? 'border-primary-500 shadow-md' : ''}`}
                                style={{
                                  background: form.type === type ? 'var(--bg-card-solid)' : 'var(--bg-card)',
                                  borderColor: form.type === type ? 'var(--color-primary)' : 'var(--border-color)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                <span className="block font-semibold mb-0.5">{type === 'MANUAL' ? 'Manuel' : type === 'PREVIEW' ? 'Preview' : type === 'PROGRESSIVE' ? 'Progressif' : 'Predictif'}</span>
                                <span style={{ color: 'var(--text-muted)' }}>
                                  {type === 'PREDICTIVE' ? 'IA optimise le pacing' :
                                   type === 'PROGRESSIVE' ? 'Un appel par agent libre' :
                                   type === 'PREVIEW' ? 'Apercu fiche avant appel' :
                                   'L\'agent compose manuellement'}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {builderStep === 1 && (
                      <div className="space-y-4">
                        <div className="border-2 border-dashed rounded-xl p-8 text-center transition-colors"
                          style={{ borderColor: 'var(--border-color)' }}
                        >
                          <Upload size={32} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
                          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Importer un fichier CSV</p>
                          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Glissez-deposez ou cliquez pour selectionner</p>
                          <label className="glass-button text-xs cursor-pointer inline-flex items-center gap-1.5">
                            <FileText size={14} /> Choisir un fichier
                            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
                          </label>
                          {csvFile && (
                            <p className="text-xs mt-2 text-emerald-600 font-medium">{csvFile.name} ({(csvFile.size / 1024).toFixed(1)} Ko)</p>
                          )}
                        </div>

                        {csvPreview.length > 0 && (
                          <div className="glass-card p-4">
                            <h4 className="text-xs font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Apercu des donnees</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr>
                                    {csvPreview[0]?.map((h, i) => (
                                      <th key={i} className="text-left p-2 font-semibold" style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)' }}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {csvPreview.slice(1).map((row, ri) => (
                                    <tr key={ri}>
                                      {row.map((cell, ci) => (
                                        <td key={ci} className="p-2" style={{ color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)' }}>{cell}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {builderStep === 2 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                              <Clock size={12} className="inline mr-1" /> Heure de debut
                            </label>
                            <input type="time" value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))} className="glass-input" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                              <Clock size={12} className="inline mr-1" /> Heure de fin
                            </label>
                            <input type="time" value={form.endTime} onChange={e => setForm(p => ({ ...p, endTime: e.target.value }))} className="glass-input" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                            <Calendar size={12} className="inline mr-1" /> Jours d'activite
                          </label>
                          <div className="flex gap-1.5">
                            {WORK_DAYS.map(day => (
                              <button
                                key={day}
                                onClick={() => setForm(p => ({
                                  ...p,
                                  workDays: p.workDays.includes(day) ? p.workDays.filter(d => d !== day) : [...p.workDays, day],
                                }))}
                                className={`px-3 py-2 rounded-lg text-xs font-medium transition-all border ${form.workDays.includes(day) ? 'text-white border-primary-500' : ''}`}
                                style={form.workDays.includes(day)
                                  ? { background: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))' }
                                  : { background: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }
                                }
                              >
                                {day}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                              <RefreshCw size={12} className="inline mr-1" /> Max tentatives
                            </label>
                            <input type="number" value={form.maxRetries} onChange={e => setForm(p => ({ ...p, maxRetries: parseInt(e.target.value) || 0 }))} className="glass-input" min={0} max={10} />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                              Delai entre tentatives (min)
                            </label>
                            <input type="number" value={form.retryDelay} onChange={e => setForm(p => ({ ...p, retryDelay: parseInt(e.target.value) || 0 }))} className="glass-input" min={1} />
                          </div>
                        </div>
                      </div>
                    )}

                    {builderStep === 3 && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                            <Users size={12} className="inline mr-1" /> Agents affectes
                          </label>
                          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Selectionnez les agents pour cette campagne</p>
                          <div className="space-y-2">
                            {['Marc Dupont', 'Sophie Martin', 'Lucas Bernard', 'Emma Petit'].map(name => (
                              <label key={name} className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all border"
                                style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                              >
                                <input type="checkbox" className="w-4 h-4 accent-primary-500 rounded" />
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold">
                                  {name.split(' ').map(n => n[0]).join('')}
                                </div>
                                <div>
                                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{name}</p>
                                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Agent</p>
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {builderStep === 4 && (
                      <div className="space-y-4">
                        <div className="glass-card p-4">
                          <h4 className="text-sm font-bold mb-3" style={{ color: 'var(--text-primary)' }}>Resume de la campagne</h4>
                          <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Nom</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{form.name || '—'}</p>
                            </div>
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Type</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{form.type}</p>
                            </div>
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Horaires</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{form.startTime} — {form.endTime}</p>
                            </div>
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Tentatives max</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{form.maxRetries}</p>
                            </div>
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Jours</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{form.workDays.join(', ')}</p>
                            </div>
                            <div>
                              <p style={{ color: 'var(--text-muted)' }}>Fichier CSV</p>
                              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>{csvFile?.name || 'Aucun'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Navigation */}
                <div className="flex justify-between mt-6">
                  <button
                    onClick={() => setBuilderStep(Math.max(0, builderStep - 1))}
                    disabled={builderStep === 0}
                    className="glass-button-secondary text-xs disabled:opacity-30"
                  >
                    Precedent
                  </button>
                  {builderStep < builderSteps.length - 1 ? (
                    <button onClick={() => setBuilderStep(builderStep + 1)} className="glass-button text-xs">
                      Suivant
                    </button>
                  ) : (
                    <button onClick={handleCreate} className="glass-button text-xs">
                      Lancer la campagne
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
