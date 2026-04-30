import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Phone, Megaphone, BarChart3,
  Settings, LogOut, Headphones, Monitor, UserCog, PhoneCall,
  GitBranch, Contact2, ChevronLeft, ChevronRight, Sun, Moon,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../contexts/ThemeContext';

const agentLinks = [
  { to: '/agent', icon: Headphones, label: 'Softphone' },
  { to: '/agent/leads', icon: Users, label: 'Leads' },
  { to: '/agent/calls', icon: Phone, label: 'Mes Appels' },
];

const supervisorLinks = [
  { to: '/supervisor', icon: Monitor, label: 'Wallboard' },
  { to: '/supervisor/agents', icon: Headphones, label: 'Agents' },
  { to: '/supervisor/calls', icon: PhoneCall, label: 'Appels Live' },
  { to: '/supervisor/reports', icon: BarChart3, label: 'Rapports' },
];

const adminLinks = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/users', icon: UserCog, label: 'Utilisateurs' },
  { to: '/admin/campaigns', icon: Megaphone, label: 'Campagnes' },
  { to: '/admin/leads', icon: Users, label: 'Leads' },
  { to: '/admin/calls', icon: Phone, label: 'Appels' },
  { to: '/admin/contacts', icon: Contact2, label: 'Contacts' },
  { to: '/admin/reports', icon: BarChart3, label: 'Rapports' },
  { to: '/admin/ivr-editor', icon: GitBranch, label: 'Editeur IVR' },
  { to: '/admin/settings', icon: Settings, label: 'Parametres' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { mode, toggleMode } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getLinks = () => {
    switch (user?.role) {
      case 'ADMIN':
      case 'MANAGER':
        return adminLinks;
      case 'SUPERVISOR':
        return supervisorLinks;
      case 'AGENT':
        return agentLinks;
      default:
        return [];
    }
  };

  return (
    <motion.aside
      className="glass-sidebar min-h-screen flex flex-col relative"
      animate={{ width: collapsed ? 72 : 256 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      {/* Logo */}
      <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20 flex-shrink-0">
            <Phone size={20} className="text-white" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <h1 className="text-lg font-extrabold gradient-text whitespace-nowrap">CallMe</h1>
                <p className="text-[9px] whitespace-nowrap uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  Cloud Call Center
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 text-white flex items-center justify-center shadow-md z-10 hover:scale-110 transition-transform"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {getLinks().map((link, i) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/agent' || link.to === '/supervisor' || link.to === '/admin'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`
            }
            title={collapsed ? link.label : undefined}
          >
            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <link.icon size={18} />
            </motion.div>
            <AnimatePresence>
              {!collapsed && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.2, delay: i * 0.02 }}
                  className="whitespace-nowrap overflow-hidden"
                >
                  {link.label}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Section */}
      <div className="p-3 border-t space-y-2" style={{ borderColor: 'var(--border-color)' }}>
        {/* Theme Toggle */}
        <button
          onClick={toggleMode}
          className={`sidebar-link w-full ${collapsed ? 'justify-center px-2' : ''}`}
          title={mode === 'light' ? 'Mode sombre' : 'Mode clair'}
        >
          {mode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="whitespace-nowrap"
              >
                {mode === 'light' ? 'Mode Sombre' : 'Mode Clair'}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        {/* User Info */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass-card p-3 overflow-hidden"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-xs font-bold shadow-md flex-shrink-0">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {user?.firstName} {user?.lastName}
                  </p>
                  <span className="glass-badge bg-primary-100 text-primary-700 text-[10px]">
                    {user?.role}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className={`sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50/30 ${collapsed ? 'justify-center px-2' : ''}`}
          title={collapsed ? 'Deconnexion' : undefined}
        >
          <LogOut size={18} />
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="whitespace-nowrap">
                Deconnexion
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </motion.aside>
  );
}
