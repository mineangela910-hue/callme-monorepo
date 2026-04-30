import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Settings, Phone, Shield, Cpu, CreditCard, Users, Globe,
  FileText, Save, ChevronRight, Palette, Bell,
} from 'lucide-react';
import Header from '../../components/layout/Header';
import { StaggerContainer, StaggerItem } from '../../components/ui/PageTransition';
import { useTheme } from '../../contexts/ThemeContext';

type SettingsSection = 'general' | 'users' | 'voip' | 'security' | 'ai' | 'billing' | 'logs';

interface SectionItem {
  id: SettingsSection;
  label: string;
  icon: typeof Settings;
  description: string;
}

const SECTIONS: SectionItem[] = [
  { id: 'general', label: 'General', icon: Globe, description: 'Branding, langue, fuseau horaire' },
  { id: 'users', label: 'Utilisateurs', icon: Users, description: 'Roles, permissions, invitations' },
  { id: 'voip', label: 'VoIP', icon: Phone, description: 'FreeSWITCH, SIP, WebSocket' },
  { id: 'security', label: 'Securite', icon: Shield, description: 'JWT, 2FA, tentatives login' },
  { id: 'ai', label: 'Intelligence Artificielle', icon: Cpu, description: 'Modeles, transcription, sentiment' },
  { id: 'billing', label: 'Facturation', icon: CreditCard, description: 'Plan, paiement, factures' },
  { id: 'logs', label: 'Logs', icon: FileText, description: 'Activite systeme, audit trail' },
];

export default function AdminSettingsPage() {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const { mode, toggleMode, branding, updateBranding } = useTheme();

  return (
    <>
      <Header title="Parametres" subtitle="Configuration du systeme" />
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-3">
            <StaggerContainer>
              <nav className="space-y-1">
                {SECTIONS.map((section, i) => (
                  <StaggerItem key={section.id}>
                    <button
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                        activeSection === section.id ? 'glass-card shadow-md' : ''
                      }`}
                      style={{
                        color: activeSection === section.id ? 'var(--color-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      <section.icon size={18} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{section.label}</p>
                        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{section.description}</p>
                      </div>
                      {activeSection === section.id && <ChevronRight size={14} />}
                    </button>
                  </StaggerItem>
                ))}
              </nav>
            </StaggerContainer>
          </div>

          {/* Content */}
          <div className="lg:col-span-9">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
            >
              {activeSection === 'general' && (
                <div className="space-y-4">
                  <div className="glass-card p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Palette size={16} style={{ color: 'var(--color-primary)' }} />
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Branding Dynamique</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Couleur primaire</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={branding.primaryColor}
                            onChange={e => updateBranding({ primaryColor: e.target.value })}
                            className="w-10 h-10 rounded-lg border-0 cursor-pointer"
                          />
                          <input value={branding.primaryColor} onChange={e => updateBranding({ primaryColor: e.target.value })} className="glass-input text-xs font-mono flex-1" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Nom de l'entreprise</label>
                        <input value={branding.companyName} onChange={e => updateBranding({ companyName: e.target.value })} className="glass-input" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Gradient debut</label>
                        <div className="flex items-center gap-2">
                          <input type="color" value={branding.primaryGradientFrom} onChange={e => updateBranding({ primaryGradientFrom: e.target.value })} className="w-10 h-10 rounded-lg border-0 cursor-pointer" />
                          <input value={branding.primaryGradientFrom} onChange={e => updateBranding({ primaryGradientFrom: e.target.value })} className="glass-input text-xs font-mono flex-1" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Gradient fin</label>
                        <div className="flex items-center gap-2">
                          <input type="color" value={branding.primaryGradientTo} onChange={e => updateBranding({ primaryGradientTo: e.target.value })} className="w-10 h-10 rounded-lg border-0 cursor-pointer" />
                          <input value={branding.primaryGradientTo} onChange={e => updateBranding({ primaryGradientTo: e.target.value })} className="glass-input text-xs font-mono flex-1" />
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>Mode</span>
                        <button
                          onClick={toggleMode}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
                        >
                          {mode === 'light' ? 'Clair' : 'Sombre'}
                        </button>
                      </div>
                      <div className="h-8 w-32 rounded-lg" style={{ background: `linear-gradient(135deg, ${branding.primaryGradientFrom}, ${branding.primaryGradientTo})` }} />
                    </div>
                  </div>

                  <div className="glass-card p-5">
                    <h3 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Notifications</h3>
                    <div className="space-y-3">
                      {['Notifications par email', 'Alertes IA en temps reel', 'Rapports automatiques'].map(item => (
                        <label key={item} className="flex items-center justify-between">
                          <span className="text-xs" style={{ color: 'var(--text-primary)' }}>{item}</span>
                          <input type="checkbox" defaultChecked className="w-4 h-4 accent-primary-500 rounded" />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'voip' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Phone size={16} className="text-blue-500" />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Configuration VoIP</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>FreeSWITCH Host</label>
                      <input defaultValue="localhost" className="glass-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>SIP Port</label>
                      <input defaultValue="5060" className="glass-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>WebSocket Port (WSS)</label>
                      <input defaultValue="7443" className="glass-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>SIP Domain</label>
                      <input defaultValue="callme.cloud" className="glass-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>STUN Server</label>
                      <input defaultValue="stun:stun.l.google.com:19302" className="glass-input" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>ESL Password</label>
                      <input type="password" defaultValue="ClueCon" className="glass-input" />
                    </div>
                  </div>
                  <button className="glass-button text-xs mt-4 flex items-center gap-1.5"><Save size={14} /> Sauvegarder</button>
                </div>
              )}

              {activeSection === 'security' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Shield size={16} className="text-emerald-500" />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Securite</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Duree Session JWT</label>
                        <input defaultValue="15m" className="glass-input" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Tentatives Max Login</label>
                        <input defaultValue="5" type="number" className="glass-input" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      {[
                        { label: 'Activer 2FA pour les admins', id: '2fa' },
                        { label: 'Forcer HTTPS', id: 'https' },
                        { label: 'Bloquer apres tentatives echouees', id: 'block' },
                      ].map(item => (
                        <label key={item.id} className="flex items-center gap-3">
                          <input type="checkbox" id={item.id} defaultChecked={item.id !== '2fa'} className="w-4 h-4 accent-primary-500 rounded" />
                          <span className="text-xs" style={{ color: 'var(--text-primary)' }}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                    <button className="glass-button text-xs flex items-center gap-1.5"><Save size={14} /> Sauvegarder</button>
                  </div>
                </div>
              )}

              {activeSection === 'ai' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Cpu size={16} className="text-purple-500" />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Intelligence Artificielle</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Modele de Transcription</label>
                        <select className="glass-input">
                          <option>Whisper (OpenAI)</option>
                          <option>Faster Whisper</option>
                          <option>Google Speech-to-Text</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Modele de Resume</label>
                        <select className="glass-input">
                          <option>GPT-4</option>
                          <option>Claude</option>
                          <option>Ollama (Local)</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {[
                        { label: 'Analyse de sentiment temps reel', checked: true },
                        { label: 'Agent Assist IA automatique', checked: true },
                        { label: 'Biometrie vocale', checked: false },
                        { label: 'Score qualite automatique', checked: true },
                      ].map(item => (
                        <label key={item.label} className="flex items-center gap-3">
                          <input type="checkbox" defaultChecked={item.checked} className="w-4 h-4 accent-primary-500 rounded" />
                          <span className="text-xs" style={{ color: 'var(--text-primary)' }}>{item.label}</span>
                        </label>
                      ))}
                    </div>
                    <button className="glass-button text-xs flex items-center gap-1.5"><Save size={14} /> Sauvegarder</button>
                  </div>
                </div>
              )}

              {activeSection === 'billing' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <CreditCard size={16} style={{ color: 'var(--color-primary)' }} />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Facturation</h3>
                  </div>
                  <div className="p-4 rounded-xl mb-4" style={{ background: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))' }}>
                    <p className="text-xs text-white/70">Plan Actuel</p>
                    <p className="text-2xl font-bold text-white">PRO</p>
                    <p className="text-xs text-white/60 mt-1">50 agents max — Toutes fonctionnalites IA</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Cle Stripe</label>
                    <input type="password" defaultValue="sk_test_..." className="glass-input" />
                  </div>
                  <button className="glass-button text-xs mt-4 flex items-center gap-1.5"><Save size={14} /> Mettre a jour</button>
                </div>
              )}

              {activeSection === 'users' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Users size={16} className="text-blue-500" />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Gestion des Utilisateurs</h3>
                  </div>
                  <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Gerez depuis la page Utilisateurs pour les actions CRUD.</p>
                  <div className="space-y-3">
                    {['ADMIN', 'MANAGER', 'SUPERVISOR', 'AGENT'].map(role => (
                      <div key={role} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
                        <div>
                          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{role}</p>
                          <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {role === 'ADMIN' ? 'Acces complet' : role === 'MANAGER' ? 'Campagnes, rapports, agents' : role === 'SUPERVISOR' ? 'Wallboard, agents, appels' : 'Softphone, leads'}
                          </p>
                        </div>
                        <span className="glass-badge bg-primary-100 text-primary-700 text-[10px]">{role}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'logs' && (
                <div className="glass-card p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <FileText size={16} style={{ color: 'var(--color-primary)' }} />
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Logs Systeme</h3>
                  </div>
                  <div className="space-y-2">
                    {[
                      { time: '10:32:15', action: 'Campagne "Prospection Q2" demarree', user: 'Admin', level: 'info' },
                      { time: '10:28:01', action: 'Agent Marc Dupont connecte via SIP', user: 'Systeme', level: 'info' },
                      { time: '10:15:42', action: 'Import 250 leads depuis fichier CSV', user: 'Manager', level: 'info' },
                      { time: '09:58:33', action: 'Tentative login echouee (x3)', user: 'unknown@test.com', level: 'warning' },
                      { time: '09:45:10', action: 'Mise a jour parametres VoIP', user: 'Admin', level: 'info' },
                      { time: '09:30:00', action: 'Service AI redemarrage', user: 'Systeme', level: 'warning' },
                    ].map((log, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-3 p-2.5 rounded-lg text-xs"
                        style={{ background: 'var(--bg-card)' }}
                      >
                        <span className="font-mono w-16 flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{log.time}</span>
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${log.level === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                        <span className="flex-1" style={{ color: 'var(--text-primary)' }}>{log.action}</span>
                        <span className="flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{log.user}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
