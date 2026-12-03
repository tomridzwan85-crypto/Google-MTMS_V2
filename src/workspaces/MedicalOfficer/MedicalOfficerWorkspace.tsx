import React from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { ClinicalFollowUpForm } from '../../components/screening/ClinicalFollowUpForm';
import { FiveStripUrineForm } from '../../components/screening/FiveStripUrineForm';
import { LftComponentForm } from '../../components/screening/LftComponentForm';
import { DbbBypassApprovalPanel } from '../../components/dbb/DbbBypassApprovalPanel';

const MedicalOfficerWorkspace: React.FC = () => {
  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Medical Officer Dashboard</h1>
        <DbbBypassApprovalPanel />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ClinicalFollowUpForm />
          <FiveStripUrineForm />
          <LftComponentForm />
        </div>
      </div>
    </AppShell>
  );
};

export default MedicalOfficerWorkspace;
