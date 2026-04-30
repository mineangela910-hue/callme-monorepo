import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  variant?: 'gradient' | 'glass';
  delay?: number;
}

export default function KpiCard({ title, value, icon: Icon, trend, variant = 'gradient', delay = 0 }: KpiCardProps) {
  if (variant === 'gradient') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay }}
        className="kpi-card relative overflow-hidden group cursor-default"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 rounded-lg bg-white/20">
              <Icon size={18} className="text-white" />
            </div>
          </div>
          <p className="text-white/80 text-xs font-medium uppercase tracking-wider">{title}</p>
          <motion.p
            className="text-3xl font-extrabold text-white mt-1"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: delay + 0.2 }}
          >
            {value}
          </motion.p>
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.isPositive ? 'text-green-200' : 'text-red-200'}`}>
              <span>{trend.isPositive ? '+' : ''}{trend.value}%</span>
              <span className="text-white/60">vs hier</span>
            </div>
          )}
        </div>
        <div className="absolute -top-6 -right-6 w-24 h-24 bg-white/10 rounded-full group-hover:scale-125 transition-transform duration-500" />
        <div className="absolute -bottom-4 -right-2 w-16 h-16 bg-white/5 rounded-full" />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="stat-card group cursor-default"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{title}</p>
          <motion.p
            className="text-2xl font-bold mt-1"
            style={{ color: 'var(--text-primary)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: delay + 0.2 }}
          >
            {value}
          </motion.p>
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${trend.isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
              <span>{trend.isPositive ? '+' : ''}{trend.value}%</span>
              <span style={{ color: 'var(--text-muted)' }}>vs hier</span>
            </div>
          )}
        </div>
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100/50 group-hover:scale-110 transition-transform duration-300">
          <Icon size={20} style={{ color: 'var(--color-primary)' }} />
        </div>
      </div>
    </motion.div>
  );
}
