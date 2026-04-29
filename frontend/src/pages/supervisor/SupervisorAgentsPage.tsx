import React from 'react';
import Header from '../../components/layout/Header';

export default function SupervisorAgentsPage() {
  return (
    <>
      <Header title="Gestion Agents" subtitle="Performance et suivi des agents" />
      <div className="flex-1 overflow-auto p-6">
        <div className="glass-card p-6">
          <p className="text-gray-500">Module de gestion detaillee des agents en cours de developpement.</p>
        </div>
      </div>
    </>
  );
}
