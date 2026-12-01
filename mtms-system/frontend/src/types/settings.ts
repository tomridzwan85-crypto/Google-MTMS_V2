export interface FacilitySettings {
  facilityName: string;
  facilityCode: string;
  address: string;
  phone: string;
  pkdName?: string;
  jknName?: string;
  updatedAt: string;
}

export interface LftUpperBounds {
  alt: number;
  ast: number;
  alp: number;
  totalBilirubin: number;
}

export interface SopConfig {
  prescriptionValidityDays: number;
  ekgThresholdMg: number;
  maxWeeklyTitrationMg: number;
  minDotDilutionMl: number;
  methadoneStrengthMgPerMl: number;
  lftUpperBounds: LftUpperBounds;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  module:
    | 'Auth'
    | 'Tetapan'
    | 'Pesakit'
    | 'DOT'
    | 'DBB'
    | 'Lejar'
    | 'Saringan'
    | 'Laporan'
    | 'Sistem';
  details: string;
}
