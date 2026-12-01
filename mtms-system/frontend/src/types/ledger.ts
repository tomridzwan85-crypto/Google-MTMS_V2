export type LedgerEntryType = 'MASUK' | 'KELUAR';

export interface LedgerAmendment {
  note: string;
  amendedBy: string;
  amendedAt: string;
}

export interface PsychotropicLedgerEntry {
  id: string;
  entryType: LedgerEntryType;
  entryDate: string; // YYYY-MM-DD
  entryTime: string; // HH:mm
  volumeMl: number;
  strengthMg: number; // volumeMl * 5
  balanceAfterMl: number;
  referenceNo: string;
  batchNo?: string;
  expiryDate?: string;
  patientId?: string;
  patientName?: string;
  methadoneId?: string;
  dispensingRecordId?: string;
  recordedBy: string;
  notes?: string;
  amendmentNote?: LedgerAmendment;
  createdAt: string;
}

export interface DailyReconciliation {
  id: string;
  date: string; // YYYY-MM-DD
  systemBalanceMl: number;
  physicalBalanceMl: number;
  varianceMl: number;
  varianceReason?: string;
  verifiedBy: string;
  verifiedAt: string;
}
