import React, { useMemo } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { UserManagementTab } from '../../components/settings/UserManagementTab';
import { SopConfigTab } from '../../components/settings/SopConfigTab';
import { BackupDataTab } from '../../components/settings/BackupDataTab';
import { FacilityProfileTab } from '../../components/settings/FacilityProfileTab';
import { DataConsistencyCheckerPanel } from '../../components/admin/DataConsistencyCheckerPanel';

const AdminWorkspace: React.FC = () => {
  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <DataConsistencyCheckerPanel />
        <FacilityProfileTab />
        <UserManagementTab />
        <SopConfigTab />
        <BackupDataTab />
      </div>
    </AppShell>
  );
};

export default AdminWorkspace;
