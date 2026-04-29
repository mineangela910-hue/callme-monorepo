import React, { useState } from 'react';
import { Bell, X, AlertTriangle, CheckCircle, Info, Brain } from 'lucide-react';
import { useSocketStore } from '../../store/socketStore';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { notifications, markNotificationRead, clearNotifications } = useSocketStore();
  const unreadCount = notifications.filter(n => !n.read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertTriangle size={14} className="text-yellow-500" />;
      case 'error': return <AlertTriangle size={14} className="text-red-500" />;
      case 'success': return <CheckCircle size={14} className="text-green-500" />;
      case 'ai_alert': return <Brain size={14} className="text-purple-500" />;
      default: return <Info size={14} className="text-blue-500" />;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-xl hover:bg-white/40 transition-all"
      >
        <Bell size={20} className="text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 glass-card-solid p-0 z-50 shadow-xl max-h-96 overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-white/20">
            <h3 className="font-bold text-sm text-gray-800">Notifications</h3>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <button onClick={clearNotifications} className="text-xs text-gray-500 hover:text-gray-700">
                  Tout effacer
                </button>
              )}
              <button onClick={() => setOpen(false)}><X size={16} className="text-gray-400" /></button>
            </div>
          </div>
          <div className="overflow-y-auto max-h-72">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">
                Aucune notification
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={`p-3 border-b border-white/10 cursor-pointer hover:bg-white/30 transition-all ${
                    !n.read ? 'bg-primary-50/30' : ''
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {getIcon(n.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{n.title}</p>
                      <p className="text-xs text-gray-500 line-clamp-2">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(n.timestamp).toLocaleTimeString('fr-FR')}
                      </p>
                    </div>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0 mt-1" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
