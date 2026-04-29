import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

interface User {
  userId: string;
  email: string;
  tenantId: string;
  role: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const response = await axios.get('http://localhost:3000/api/v1/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });

        setUser(response.data.user);

        // Fetch permissions
        const permResponse = await axios.get('http://localhost:3000/api/v1/auth/permissions', {
          headers: { Authorization: `Bearer ${token}` },
        });

        setPermissions(permResponse.data.permissions);
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch user data');
        navigate('/login');
      }
    };

    fetchUserData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-white">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white">
      {/* Header */}
      <div className="backdrop-blur-md bg-white/30 border-b border-white/20 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
              CALLME
            </h1>
            <p className="text-sm text-gray-600">Dashboard</p>
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* User Card */}
        <div className="backdrop-blur-md bg-white/30 border border-white/20 rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">User Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Email</p>
              <p className="text-lg font-medium text-gray-800">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Role</p>
              <p className="text-lg font-medium text-gray-800 capitalize">{user?.role}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">User ID</p>
              <p className="text-sm font-mono text-gray-600">{user?.userId}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Tenant ID</p>
              <p className="text-sm font-mono text-gray-600">{user?.tenantId}</p>
            </div>
          </div>
        </div>

        {/* Permissions Card */}
        <div className="backdrop-blur-md bg-white/30 border border-white/20 rounded-2xl shadow-lg p-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Permissions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {permissions.map((permission) => (
              <div
                key={permission}
                className="bg-gradient-to-r from-orange-50 to-orange-100 border border-orange-200 rounded-lg px-4 py-2"
              >
                <p className="text-sm font-medium text-orange-900">{permission}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Coming Soon */}
        <div className="mt-8 backdrop-blur-md bg-white/30 border border-white/20 rounded-2xl shadow-lg p-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">🚀 Coming Soon</h2>
          <p className="text-gray-600 mb-4">The following modules are under development:</p>
          <ul className="space-y-2 text-gray-700">
            <li>✨ WebRTC Browser Softphone</li>
            <li>📞 Lead Management & CRM</li>
            <li>🎯 Dialer Engine (Manual, Progressive, Predictive)</li>
            <li>📊 Real-time Supervisor Panel</li>
            <li>🤖 AI Quality Scoring & Insights</li>
            <li>💰 Billing & Usage Tracking</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
