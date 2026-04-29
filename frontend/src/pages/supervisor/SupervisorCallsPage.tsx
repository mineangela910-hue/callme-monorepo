import React from 'react';
import Header from '../../components/layout/Header';

export default function SupervisorCallsPage() {
  return (
    <>
      <Header title="Appels Live" subtitle="Appels en cours et historique" />
      <div className="flex-1 overflow-auto p-6">
        <div className="glass-card p-6">
          <p className="text-gray-500">Module d'ecoute et d'intervention en cours de developpement.</p>
        </div>
      </div>
    </>
  );
}
