import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  color?: 'orange' | 'blue' | 'green' | 'purple' | 'red';
}

const colorMap = {
  orange: 'from-primary-400 to-primary-600',
  blue: 'from-blue-400 to-blue-600',
  green: 'from-emerald-400 to-emerald-600',
  purple: 'from-purple-400 to-purple-600',
  red: 'from-red-400 to-red-600',
};

const bgColorMap = {
  orange: 'bg-primary-50',
  blue: 'bg-blue-50',
  green: 'bg-emerald-50',
  purple: 'bg-purple-50',
  red: 'bg-red-50',
};

export default function StatCard({ title, value, subtitle, icon: Icon, trend, color = 'orange' }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
              <span>{trend.isPositive ? '+' : ''}{trend.value}%</span>
              <span className="text-gray-400">vs hier</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${bgColorMap[color]}`}>
          <Icon size={22} className={`bg-gradient-to-br ${colorMap[color]} bg-clip-text`} style={{ color: color === 'orange' ? '#f97316' : color === 'blue' ? '#3b82f6' : color === 'green' ? '#10b981' : color === 'purple' ? '#8b5cf6' : '#ef4444' }} />
        </div>
      </div>
    </div>
  );
}
