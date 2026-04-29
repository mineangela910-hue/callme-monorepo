import React from 'react';
import { Search, Wifi } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useSocketStore } from '../../store/socketStore';
import NotificationBell from '../shared/NotificationBell';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export default function Header({ title, subtitle }: HeaderProps) {
  const { user } = useAuthStore();

  return (
    <header className="glass-header px-6 py-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative hidden md:block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              className="glass-input pl-10 py-2 w-64 text-sm"
            />
          </div>

          {/* Connection Status */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${useSocketStore.getState().connected ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
            <Wifi size={12} className={useSocketStore.getState().connected ? 'text-green-500' : 'text-gray-400'} />
            <span className={`text-xs font-medium ${useSocketStore.getState().connected ? 'text-green-700' : 'text-gray-500'}`}>
              {useSocketStore.getState().connected ? 'Connecte' : 'Hors ligne'}
            </span>
          </div>

          {/* Notifications */}
          <NotificationBell />

          {/* Avatar */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold shadow-md">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
        </div>
      </div>
    </header>
  );
}
