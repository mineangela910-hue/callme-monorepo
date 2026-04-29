import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Phone, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    tenantName: '',
    tenantSlug: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
  });
  const [error, setError] = useState('');
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'tenantName' ? { tenantSlug: value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-') } : {}),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await register(formData);
      navigate('/');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || 'Echec de l\'inscription');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gradient-to-br from-primary-50 via-white to-primary-50/30">
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-200/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-primary-300/15 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-lg shadow-primary-500/30 mb-4">
            <Phone size={28} className="text-white" />
          </div>
          <h1 className="text-4xl font-extrabold gradient-text">CallMe</h1>
          <p className="text-gray-400 text-sm mt-1">Creer votre organisation</p>
        </div>

        <div className="glass-card-solid p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50/80 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">Prenom</label>
                <input name="firstName" value={formData.firstName} onChange={handleChange} className="glass-input" required />
              </div>
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1.5">Nom</label>
                <input name="lastName" value={formData.lastName} onChange={handleChange} className="glass-input" required />
              </div>
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-medium mb-1.5">Nom de l'organisation</label>
              <input name="tenantName" value={formData.tenantName} onChange={handleChange} placeholder="Mon Entreprise" className="glass-input" required />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-medium mb-1.5">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="admin@entreprise.com" className="glass-input" required />
            </div>

            <div>
              <label className="block text-gray-700 text-sm font-medium mb-1.5">Mot de passe</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Min. 8 caracteres" className="glass-input" required minLength={8} />
            </div>

            <button type="submit" disabled={isLoading} className="glass-button w-full flex items-center justify-center gap-2">
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>Creer mon compte <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
              Deja un compte ? Se connecter
            </Link>
          </div>
        </div>

        <p className="text-center text-gray-400 text-xs mt-6">
          Developpe par <span className="font-semibold text-gray-500">Ainsi Consulting</span>
        </p>
      </div>
    </div>
  );
}
