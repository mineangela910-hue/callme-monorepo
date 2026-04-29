import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Phone, Megaphone, BarChart3,
  Settings, LogOut, Headphones, Monitor, UserCog, PhoneCall,
  GitBranch, Contact2,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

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
  const navigate = useNavigate();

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
    <aside className="glass-sidebar w-64 min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-white/20">
        <h1 className="text-2xl font-extrabold gradient-text tracking-tight">CallMe</h1>
        <p className="text-[10px] text-gray-400 mt-1 tracking-widest uppercase">by Ainsi Consulting</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {getLinks().map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/agent' || link.to === '/supervisor' || link.to === '/admin'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
            }
          >
            <link.icon size={18} />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-white/20">
        <div className="glass-card p-3 mb-3">
          <p className="text-sm font-semibold text-gray-800 truncate">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          <span className="glass-badge bg-primary-100 text-primary-700 mt-1 inline-block">
            {user?.role}
          </span>
        </div>
        <button onClick={handleLogout} className="sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50/50">
          <LogOut size={18} />
          <span>Deconnexion</span>
        </button>
      </div>
    </aside>
  );
}
