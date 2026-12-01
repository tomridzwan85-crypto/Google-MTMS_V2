import type { DbbAssessment } from './dbb';
import type { RegimenCategory } from './dispensing';

export type TreatmentPhase = 'Induksi' | 'Pentitratan' | 'Pengekalan';

export type PatientStatus =
  | 'Aktif'
  | 'Tamat'
  | 'Digantung'
  | 'Berpindah'
  | 'Meninggal Dunia';

export interface ActivePrescription {
  doseMg: number;
  prescribedDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  prescribedBy: string;
  notes?: string;
}

export interface Patient {
  id: string;
  methadoneId: string; // MTM-YYYY-XXXX
  fullName: string;
  icNumber: string;
  dob: string; // YYYY-MM-DD
  gender?: 'Lelaki' | 'Perempuan';
  phone: string;
  address: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  startDate: string; // YYYY-MM-DD
  phase: TreatmentPhase;
  status: PatientStatus;
  defaultRegimen?: RegimenCategory;
  splitMorningMg?: number;
  dsm5Confirmed: boolean;
  consentSigned: boolean; // Lampiran 2
  parentGuardianConsent?: boolean; // Required if age < 18
  activePrescription: ActivePrescription;
  dbbAssessment?: DbbAssessment;
  createdAt: string;
  updatedAt: string;
}
