import type { StaffUser, AuthSession } from './auth';
import type { FacilitySettings, SopConfig, AuditLogEntry } from './settings';
import type { Patient } from './patient';
import type { DispensingRecord } from './dispensing';
import type { PsychotropicLedgerEntry, DailyReconciliation } from './ledger';
import type {
  UrineTestRecord,
  LabScreeningRecord,
  EkgRecord,
  ClinicalAssessment,
} from './screening';
import type { IncidentReport, OfficialDocumentLog } from './reports';

export * from './auth';
export * from './settings';
export * from './patient';
export * from './dispensing';
export * from './dbb';
export * from './ledger';
export * from './screening';
export * from './reports';

export interface MtmsDatabase {
  version: number;
  facilitySettings: FacilitySettings;
  sopConfig: SopConfig;
  users: StaffUser[];
  patients: Patient[];
  dispensingRecords: DispensingRecord[];
  psychotropicLedger: PsychotropicLedgerEntry[];
  dailyReconciliations: DailyReconciliation[];
  urineTests: UrineTestRecord[];
  labScreenings: LabScreeningRecord[];
  ekgRecords: EkgRecord[];
  clinicalAssessments: ClinicalAssessment[];
  incidentReports: IncidentReport[];
  officialDocumentLogs: OfficialDocumentLog[];
  auditLogs: AuditLogEntry[];
}

export type AppPageId =
  | 'dashboard'
  | 'dot'
  | 'dbb'
  | 'patients'
  | 'screening'
  | 'ledger'
  | 'reports'
  | 'settings';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

export type ActiveSession = AuthSession | null;
