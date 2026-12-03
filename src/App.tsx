import React from 'react';
import { ToastContainer } from './components/common/ToastContainer';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { FacilityProvider } from './context/FacilityContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './hooks/useAuth';
import { LoginPage } from './pages/LoginPage';
import AdminWorkspace from './workspaces/Admin/AdminWorkspace';
import MedicalOfficerWorkspace from './workspaces/MedicalOfficer/MedicalOfficerWorkspace';
import PharmacistWorkspace from './workspaces/Pharmacist/PharmacistWorkspace';
import NurseWorkspace from './workspaces/Nurse/NurseWorkspace';

const RoleBasedRouter: React.FC = () => {
  const { session } = useAuth();

  if (!session) {
    return <LoginPage />;
  }

  switch (session.role) {
    case 'Admin':
      return <AdminWorkspace />;
    case 'Pegawai Perubatan':
      return <MedicalOfficerWorkspace />;
    case 'Pegawai Farmasi':
      return <PharmacistWorkspace />;
    case 'PPP / Jururawat':
      return <NurseWorkspace />;
    default:
      return <div>Invalid Role</div>;
  }
};

export default function App() {
  return (
    <ToastProvider>
      <AppProvider>
        <FacilityProvider>
          <AuthProvider>
            <RoleBasedRouter />
            <ToastContainer />
          </AuthProvider>
        </FacilityProvider>
      </AppProvider>
    </ToastProvider>
  );
}
