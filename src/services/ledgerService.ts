import type {
  AuthSession,
  DailyReconciliation,
  MtmsDatabase,
  PsychotropicLedgerEntry,
} from '../types';
import { getNowTimeHHMM, getTodayIsoDate } from '../utils/dateFormatters';
import { appendAuditLog } from './auditService';
import { generateId } from './storageService';

export function getSortedLedgerEntries(
  ledger: PsychotropicLedgerEntry[],
): PsychotropicLedgerEntry[] {
  return [...ledger].sort((a, b) => {
    const d = a.entryDate.localeCompare(b.entryDate);
    if (d !== 0) return d;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getCurrentLedgerBalanceMl(
  ledger: PsychotropicLedgerEntry[],
): number {
  const sorted = getSortedLedgerEntries(ledger);
  if (sorted.length === 0) return 0;
  return Number(sorted[sorted.length - 1].balanceAfterMl.toFixed(2));
}

export function recordLedgerStockIn(
  db: MtmsDatabase,
  session: AuthSession | null,
  payload: {
    volumeMl: number;
    referenceNo: string;
    batchNo: string;
    expiryDate: string;
    entryDate?: string;
    notes?: string;
  },
): MtmsDatabase {
  const volumeMl = Number(payload.volumeMl);
  if (!volumeMl || volumeMl <= 0) {
    throw new Error('Isipadu stok masuk mestilah lebih daripada 0 ml.');
  }
  if (!payload.referenceNo.trim() || !payload.batchNo.trim()) {
    throw new Error('No. Rujukan Invois/Inden dan No. Kelompok (Batch) wajib diisi.');
  }

  const strengthPerMl = db.sopConfig.methadoneStrengthMgPerMl || 5;
  const currentBalance = getCurrentLedgerBalanceMl(db.psychotropicLedger);
  const balanceAfterMl = Number((currentBalance + volumeMl).toFixed(2));
  const nowIso = new Date().toISOString();

  const entry: PsychotropicLedgerEntry = {
    id: generateId('ldg'),
    entryType: 'MASUK',
    entryDate: payload.entryDate || getTodayIsoDate(),
    entryTime: getNowTimeHHMM(),
    volumeMl,
    strengthMg: Number((volumeMl * strengthPerMl).toFixed(2)),
    balanceAfterMl,
    referenceNo: payload.referenceNo.trim(),
    batchNo: payload.batchNo.trim(),
    expiryDate: payload.expiryDate,
    recordedBy: session?.fullName || 'Pegawai Farmasi',
    notes: payload.notes?.trim(),
    createdAt: nowIso,
  };

  return appendAuditLog(
    { ...db, psychotropicLedger: [...db.psychotropicLedger, entry] },
    session,
    'Lejar',
    'STOK_MASUK_PSIKOTROPIK',
    `Stok masuk direkodkan: +${volumeMl} ml (${entry.strengthMg} mg) · No. Ruj ${entry.referenceNo} · Kelompok ${entry.batchNo} · Baki baru ${balanceAfterMl} ml.`,
  );
}

export function appendLedgerStockOut(
  db: MtmsDatabase,
  session: AuthSession | null,
  payload: {
    volumeMl: number;
    referenceNo: string;
    patientId: string;
    patientName: string;
    methadoneId: string;
    dispensingRecordId: string;
    entryDate?: string;
    notes?: string;
  },
): MtmsDatabase {
  const volumeMl = Number(payload.volumeMl);
  const strengthPerMl = db.sopConfig.methadoneStrengthMgPerMl || 5;
  const currentBalance = getCurrentLedgerBalanceMl(db.psychotropicLedger);
  const balanceAfterMl = Number((currentBalance - volumeMl).toFixed(2));

  if (balanceAfterMl < 0) {
    throw new Error(
      `Baki stok Methadone (${currentBalance} ml) tidak mencukupi untuk pengeluaran ${volumeMl} ml. Sila rekod Stok Masuk terlebih dahulu.`,
    );
  }

  const entry: PsychotropicLedgerEntry = {
    id: generateId('ldg'),
    entryType: 'KELUAR',
    entryDate: payload.entryDate || getTodayIsoDate(),
    entryTime: getNowTimeHHMM(),
    volumeMl,
    strengthMg: Number((volumeMl * strengthPerMl).toFixed(2)),
    balanceAfterMl,
    referenceNo: payload.referenceNo,
    patientId: payload.patientId,
    patientName: payload.patientName,
    methadoneId: payload.methadoneId,
    dispensingRecordId: payload.dispensingRecordId,
    recordedBy: session?.fullName || 'Staf Bertugas',
    notes: payload.notes,
    createdAt: new Date().toISOString(),
  };

  return {
    ...db,
    psychotropicLedger: [...db.psychotropicLedger, entry],
  };
}

export function addLedgerAmendmentNote(
  db: MtmsDatabase,
  session: AuthSession | null,
  entryId: string,
  note: string,
): MtmsDatabase {
  const cleanNote = note.trim();
  if (!cleanNote) {
    throw new Error('Catatan pindaan bertarikh wajib diisi.');
  }

  const target = db.psychotropicLedger.find((e) => e.id === entryId);
  if (!target) {
    throw new Error('Entri lejar tidak ditemui.');
  }

  const nowIso = new Date().toISOString();
  const updated = db.psychotropicLedger.map((e) =>
    e.id === entryId
      ? {
          ...e,
          amendmentNote: {
            note: cleanNote,
            amendedBy: session?.fullName || 'Pegawai Farmasi',
            amendedAt: nowIso,
          },
        }
      : e,
  );

  return appendAuditLog(
    { ...db, psychotropicLedger: updated },
    session,
    'Lejar',
    'CATATAN_PINDAAN_LEJAR',
    `Catatan pindaan ditambah pada entri lejar ${target.referenceNo} (${target.entryDate}): "${cleanNote}".`,
  );
}

export function recordDailyCheckAndFound(
  db: MtmsDatabase,
  session: AuthSession | null,
  payload: {
    physicalBalanceMl: number;
    varianceReason?: string;
    date?: string;
  },
): MtmsDatabase {
  const date = payload.date || getTodayIsoDate();
  const systemBalanceMl = getCurrentLedgerBalanceMl(db.psychotropicLedger);
  const physicalBalanceMl = Number(payload.physicalBalanceMl);
  const varianceMl = Number((physicalBalanceMl - systemBalanceMl).toFixed(2));

  if (Math.abs(varianceMl) > 0.01 && !payload.varianceReason?.trim()) {
    throw new Error(
      'Terdapat selisih antara baki sistem dan baki fizikal. Catatan sebab selisih wajib diisi.',
    );
  }

  const rec: DailyReconciliation = {
    id: generateId('rec'),
    date,
    systemBalanceMl,
    physicalBalanceMl,
    varianceMl,
    varianceReason: payload.varianceReason?.trim() || undefined,
    verifiedBy: session?.fullName || 'Pegawai Bertugas',
    verifiedAt: new Date().toISOString(),
  };

  const filtered = db.dailyReconciliations.filter((r) => r.date !== date);
  return appendAuditLog(
    { ...db, dailyReconciliations: [rec, ...filtered] },
    session,
    'Lejar',
    'TUTUP_KAUNTER_CHECK_AND_FOUND',
    `Semakan tutup kaunter (${date}): Baki Sistem ${systemBalanceMl} ml · Baki Fizikal ${physicalBalanceMl} ml · Selisih ${varianceMl} ml${rec.varianceReason ? ` (${rec.varianceReason})` : ''}.`,
  );
}
