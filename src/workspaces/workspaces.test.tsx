import React from 'react';
import { render } from '@testing-library/react';
import AdminWorkspace from './Admin/AdminWorkspace';
import MedicalOfficerWorkspace from './MedicalOfficer/MedicalOfficerWorkspace';
import PharmacistWorkspace from './Pharmacist/PharmacistWorkspace';
import NurseWorkspace from './Nurse/NurseWorkspace';

describe('Workspace Components', () => {
  test('renders AdminWorkspace', () => {
    const { getByText } = render(<AdminWorkspace />);
    expect(getByText('Admin Workspace')).toBeInTheDocument();
  });

  test('renders MedicalOfficerWorkspace', () => {
    const { getByText } = render(<MedicalOfficerWorkspace />);
    expect(getByText('Medical Officer Workspace')).toBeInTheDocument();
  });

  test('renders PharmacistWorkspace', () => {
    const { getByText } = render(<PharmacistWorkspace />);
    expect(getByText('Pharmacist Workspace')).toBeInTheDocument();
  });

  test('renders NurseWorkspace', () => {
    const { getByText } = render(<NurseWorkspace />);
    expect(getByText('Nurse Workspace')).toBeInTheDocument();
  });
});
