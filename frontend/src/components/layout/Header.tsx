import React from 'react';
import { Search, Wifi, Bell } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { useSocketStore } from '../../store/socketStore';

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function Header({ title, subtitle, actions }: HeaderProps) {
  const { user } = useAuthStore();
  const connected = useSocketStore(s => s.connected);
  const notifications = useSocketStore(s => s.notifications);
  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  return (
    <header className="glass-header px-6 py-3.5">
      <div className="flex justify-between items-center">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
          {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
        </motion.div>

        <div className="flex items-center gap-3">
          {actions}

          {/* Search */}
          <div className="relative hidden md:block">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Rechercher..."
              className="glass-input pl-9 py-2 w-56 text-xs"
            />
          </div>

          {/* Connection Status */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border ${
            connected
              ? 'bg-emerald-50/80 border-emerald-200/50 text-emerald-700'
              : 'border-gray-200/50 text-gray-500'
          }`} style={!connected ? { background: 'var(--bg-card)' } : undefined}>
            <Wifi size={11} className={connected ? 'text-emerald-500' : ''} style={!connected ? { color: 'var(--text-muted)' } : undefined} />
            {connected ? 'Connecte' : 'Hors ligne'}
          </div>

          {/* Notifications */}
          <button className="relative p-2 rounded-xl transition-colors hover:bg-white/20" style={{ color: 'var(--text-secondary)' }}>
            <Bell size={18} />
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </button>

          {/* User Avatar */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <span className="hidden lg:block text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              {user?.firstName}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
