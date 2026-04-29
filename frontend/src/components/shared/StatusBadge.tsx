import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'lead' | 'call' | 'campaign' | 'agent' | 'user';
}

const statusColors: Record<string, string> = {
  // Lead statuses
  NEW: 'bg-blue-100 text-blue-700 border-blue-200',
  CONTACTED: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  QUALIFIED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  CONVERTED: 'bg-green-100 text-green-700 border-green-200',
  LOST: 'bg-red-100 text-red-700 border-red-200',
  DO_NOT_CALL: 'bg-gray-100 text-gray-700 border-gray-200',
  // Call statuses
  RINGING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
  COMPLETED: 'bg-green-100 text-green-700 border-green-200',
  MISSED: 'bg-red-100 text-red-700 border-red-200',
  VOICEMAIL: 'bg-purple-100 text-purple-700 border-purple-200',
  FAILED: 'bg-red-100 text-red-700 border-red-200',
  TRANSFERRED: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  // Campaign statuses
  DRAFT: 'bg-gray-100 text-gray-700 border-gray-200',
  ACTIVE: 'bg-green-100 text-green-700 border-green-200',
  PAUSED: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  ARCHIVED: 'bg-gray-100 text-gray-700 border-gray-200',
  // Agent statuses
  AVAILABLE: 'bg-green-100 text-green-700 border-green-200',
  ON_CALL: 'bg-blue-100 text-blue-700 border-blue-200',
  BREAK: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  AFTER_CALL: 'bg-purple-100 text-purple-700 border-purple-200',
  OFFLINE: 'bg-gray-100 text-gray-700 border-gray-200',
  // User statuses
  INACTIVE: 'bg-gray-100 text-gray-700 border-gray-200',
  SUSPENDED: 'bg-red-100 text-red-700 border-red-200',
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const colorClass = statusColors[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span className={`glass-badge border ${colorClass}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
