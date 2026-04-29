import React from 'react';
import Header from '../../components/layout/Header';
import { Phone, Shield, Cpu, CreditCard } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <>
      <Header title="Parametres" subtitle="Configuration du systeme" />
      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* VoIP Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-blue-50"><Phone size={20} className="text-blue-600" /></div>
              <h3 className="text-lg font-bold text-gray-800">Telephonie VoIP</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">FreeSWITCH Host</label>
                <input defaultValue="localhost" className="glass-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">SIP Port</label>
                <input defaultValue="5060" className="glass-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">WebSocket Port (WSS)</label>
                <input defaultValue="7443" className="glass-input" />
              </div>
              <button className="glass-button text-sm">Sauvegarder</button>
            </div>
          </div>

          {/* Security */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-green-50"><Shield size={20} className="text-green-600" /></div>
              <h3 className="text-lg font-bold text-gray-800">Securite</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Duree Session JWT</label>
                <input defaultValue="15m" className="glass-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Tentatives Max de Login</label>
                <input defaultValue="5" type="number" className="glass-input" />
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="2fa" className="w-4 h-4 accent-primary-500" />
                <label htmlFor="2fa" className="text-sm text-gray-700">Activer 2FA pour les admins</label>
              </div>
              <button className="glass-button text-sm">Sauvegarder</button>
            </div>
          </div>

          {/* AI Settings */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-purple-50"><Cpu size={20} className="text-purple-600" /></div>
              <h3 className="text-lg font-bold text-gray-800">Intelligence Artificielle</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Modele de Transcription</label>
                <select className="glass-input">
                  <option>Whisper (OpenAI)</option>
                  <option>Faster Whisper</option>
                  <option>Google Speech-to-Text</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Modele de Resume</label>
                <select className="glass-input">
                  <option>GPT-4</option>
                  <option>Claude</option>
                  <option>Ollama (Local)</option>
                </select>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="sentiment" defaultChecked className="w-4 h-4 accent-primary-500" />
                <label htmlFor="sentiment" className="text-sm text-gray-700">Analyse de sentiment temps reel</label>
              </div>
              <button className="glass-button text-sm">Sauvegarder</button>
            </div>
          </div>

          {/* Billing */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-primary-50"><CreditCard size={20} className="text-primary-600" /></div>
              <h3 className="text-lg font-bold text-gray-800">Facturation</h3>
            </div>
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-gradient-to-r from-primary-50 to-primary-100/50">
                <p className="text-sm font-medium text-gray-600">Plan Actuel</p>
                <p className="text-2xl font-bold text-primary-600">PRO</p>
                <p className="text-xs text-gray-500 mt-1">50 agents max - Toutes fonctionnalites IA</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Cle Stripe</label>
                <input type="password" defaultValue="sk_test_..." className="glass-input" />
              </div>
              <button className="glass-button text-sm">Mettre a jour</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
