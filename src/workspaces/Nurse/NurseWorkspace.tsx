import React from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { PatientRegistryPage } from '../../pages/PatientRegistryPage';
import { MonthlyTreatmentCalendar } from '../../components/dashboard/MonthlyTreatmentCalendar';
import { NurseQuickActionPanel } from '../../components/nurse/NurseQuickActionPanel';

const NurseWorkspace: React.FC = () => {
  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Nurse Dashboard</h1>
        <NurseQuickActionPanel
          onOpenRegister={() => {}}
          onNavigatePage={() => {}}
        />
        <MonthlyTreatmentCalendar />
        <PatientRegistryPage />
      </div>
    </AppShell>
  );
};

export default NurseWorkspace;
