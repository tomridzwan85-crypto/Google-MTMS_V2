import { MALAY_MONTHS } from '../constants/sopDefaults';
import type { DispensingRecord, MtmsDatabase, Patient } from '../types';
import {
  addDaysToIsoDate,
  formatShortDate,
  isPrescriptionExpired,
} from './dateFormatters';

export type CalendarTreatmentCategory =
  | 'DOT'
  | 'DOT_DBB'
  | 'SPLIT_DOSE'
  | 'LAIN_LAIN';

export interface CalendarPatientEntry {
  patientId: string;
  methadoneId: string;
  fullName: string;
  doseMg: number;
  phase: Patient['phase'];
  category: CalendarTreatmentCategory;
  source: 'Direkod' | 'Dijadualkan';
  detailLabel: string;
  targetPage: 'dot' | 'dbb' | 'patients';
}

export interface CalendarDaySummary {
  dateIso: string;
  dayNumber: number;
  weekdayIndex: number; // 0 = Isnin ... 6 = Ahad
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
  totalCount: number;
  counts: {
    DOT: number;
    DOT_DBB: number;
    SPLIT_DOSE: number;
    LAIN_LAIN: number;
  };
  entries: CalendarPatientEntry[];
}

export interface MonthlyTreatmentCalendarData {
  year: number;
  month: number; // 1-12
  monthLabel: string;
  leadingEmptyCells: number; // 0 (Isnin) .. 6 (Ahad)
  days: CalendarDaySummary[];
  monthlyTotals: {
    totalPatientDays: number;
    DOT: number;
    DOT_DBB: number;
    SPLIT_DOSE: number;
    LAIN_LAIN: number;
    activeDatesCount: number;
  };
}

export const CALENDAR_CATEGORY_META: Record<
  CalendarTreatmentCategory,
  {
    key: CalendarTreatmentCategory;
    shortLabel: string;
    label: string;
    description: string;
    textColorClass: string;
    cellBgClass: string;
    borderClass: string;
    swatchBgClass: string;
  }
> = {
  DOT: {
    key: 'DOT',
    shortLabel: 'DOT',
    label: 'DOT (Harian)',
    description: 'Rawatan terus di kaunter (Directly Observed Therapy)',
    textColorClass: 'text-[#0F766E]',
    cellBgClass: 'bg-[#F0FDFA]',
    borderClass: 'border-teal-200',
    swatchBgClass: 'bg-[#0F766E]',
  },
  DOT_DBB: {
    key: 'DOT_DBB',
    shortLabel: 'DOT+DBB',
    label: 'DOT + DBB',
    description: 'Pesakit DOT dengan bekalan / liputan Dos Bawa Balik (1–6 Botol)',
    textColorClass: 'text-[#1D4ED8]',
    cellBgClass: 'bg-[#EFF6FF]',
    borderClass: 'border-blue-200',
    swatchBgClass: 'bg-[#1D4ED8]',
  },
  SPLIT_DOSE: {
    key: 'SPLIT_DOSE',
    shortLabel: 'Split',
    label: 'Split Dose',
    description: 'Regimen dos terbahagi (Pagi di kaunter & Petang/Malam)',
    textColorClass: 'text-[#B45309]',
    cellBgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-amber-200',
    swatchBgClass: 'bg-[#D97706]',
  },
  LAIN_LAIN: {
    key: 'LAIN_LAIN',
    shortLabel: 'Lain',
    label: 'Lain-lain',
    description: 'Permohonan TCA agensi lain, Bypass DBB atau semakan khas',
    textColorClass: 'text-[#6D28D9]',
    cellBgClass: 'bg-[#F5F3FF]',
    borderClass: 'border-violet-200',
    swatchBgClass: 'bg-[#6D28D9]',
  },
};

function getMondayBasedWeekday(year: number, month: number, day: number): number {
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7; // 0=Mon..6=Sun
}

function classifyRecordsForPatientOnDate(
  records: DispensingRecord[],
  patient: Patient | undefined,
): CalendarPatientEntry | null {
  if (records.length === 0) return null;

  const first = records[0];
  const methadoneId = patient?.methadoneId || first.methadoneId;
  const fullName = patient?.fullName || first.patientName;
  const phase = patient?.phase || 'Pengekalan';
  const doseMg = patient?.activePrescription.doseMg ?? first.doseMg;

  const tcaOrBypass = records.find(
    (r) =>
      r.regimenCategory === 'Request Due to TCA other agency' ||
      Boolean(r.tcaAgencyName) ||
      Boolean(r.isBypassDbb),
  );
  if (tcaOrBypass) {
    const detailLabel = tcaOrBypass.isBypassDbb
      ? `Bypass DBB (${tcaOrBypass.bypassReasonType || 'Farmasi'}) · ${tcaOrBypass.bottleCount} btl`
      : `TCA: ${tcaOrBypass.tcaAgencyName || 'Agensi Lain'} · ${tcaOrBypass.bottleCount} btl`;
    return {
      patientId: first.patientId,
      methadoneId,
      fullName,
      doseMg,
      phase,
      category: 'LAIN_LAIN',
      source: 'Direkod',
      detailLabel,
      targetPage: 'dbb',
    };
  }

  const splitRec = records.find(
    (r) =>
      r.regimenCategory === 'Split Dose' || r.mode === 'Split-Dose',
  );
  if (splitRec) {
    const splitInfo =
      splitRec.splitMorningDoseMg && splitRec.splitEveningDoseMg
        ? `Pagi ${splitRec.splitMorningDoseMg} mg + Petang ${splitRec.splitEveningDoseMg} mg`
        : `${splitRec.doseMg} mg (Split Dose)`;
    return {
      patientId: first.patientId,
      methadoneId,
      fullName,
      doseMg,
      phase,
      category: 'SPLIT_DOSE',
      source: 'Direkod',
      detailLabel: splitInfo,
      targetPage: 'dot',
    };
  }

  const dbbRec = records.find(
    (r) =>
      r.regimenCategory === 'DOT & DBB (1-6 Botol)' ||
      r.dispensingType === 'DBB',
  );
  if (dbbRec) {
    return {
      patientId: first.patientId,
      methadoneId,
      fullName,
      doseMg,
      phase,
      category: 'DOT_DBB',
      source: 'Direkod',
      detailLabel: `DOT + DBB ${dbbRec.bottleCount} btl (${formatShortDate(dbbRec.coverageStartDate)}–${formatShortDate(dbbRec.coverageEndDate)})`,
      targetPage: 'dbb',
    };
  }

  return {
    patientId: first.patientId,
    methadoneId,
    fullName,
    doseMg,
    phase,
    category: 'DOT',
    source: 'Direkod',
    detailLabel: `DOT disahkan (${first.doseMg} mg · ${first.volumeMl} ml)`,
    targetPage: 'dot',
  };
}

function projectPatientScheduleForDate(
  patient: Patient,
  dateIso: string,
  weekdayIndex: number,
): CalendarPatientEntry {
  const activeBypass = patient.dbbAssessment?.bypassApproval;
  if (activeBypass?.active) {
    const bypassEnd = addDaysToIsoDate(
      activeBypass.startDate,
      Math.max(1, activeBypass.requestedBottles) - 1,
    );
    if (dateIso >= activeBypass.startDate && dateIso <= bypassEnd) {
      return {
        patientId: patient.id,
        methadoneId: patient.methadoneId,
        fullName: patient.fullName,
        doseMg: patient.activePrescription.doseMg,
        phase: patient.phase,
        category: 'LAIN_LAIN',
        source: 'Dijadualkan',
        detailLabel: `Bypass DBB (${activeBypass.reasonType}) · ${activeBypass.requestedBottles} btl`,
        targetPage: 'dbb',
      };
    }
  }

  if (patient.defaultRegimen === 'Request Due to TCA other agency') {
    return {
      patientId: patient.id,
      methadoneId: patient.methadoneId,
      fullName: patient.fullName,
      doseMg: patient.activePrescription.doseMg,
      phase: patient.phase,
      category: 'LAIN_LAIN',
      source: 'Dijadualkan',
      detailLabel: 'Jadual Permohonan TCA Agensi Lain',
      targetPage: 'dot',
    };
  }

  if (
    patient.defaultRegimen === 'Split Dose' ||
    Boolean(patient.splitMorningMg)
  ) {
    const morning = patient.splitMorningMg;
    const evening =
      morning !== undefined
        ? Math.max(0, patient.activePrescription.doseMg - morning)
        : undefined;
    return {
      patientId: patient.id,
      methadoneId: patient.methadoneId,
      fullName: patient.fullName,
      doseMg: patient.activePrescription.doseMg,
      phase: patient.phase,
      category: 'SPLIT_DOSE',
      source: 'Dijadualkan',
      detailLabel:
        morning !== undefined && evening !== undefined
          ? `Dijadualkan Split: ${morning} mg + ${evening} mg`
          : `Dijadualkan Split Dose (${patient.activePrescription.doseMg} mg)`,
      targetPage: 'dot',
    };
  }

  const isWeekendOrFridayPickup = weekdayIndex >= 4; // Jumaat(4), Sabtu(5), Ahad(6)
  if (
    patient.defaultRegimen === 'DOT & DBB (1-6 Botol)' ||
    (patient.dbbAssessment?.eligible &&
      patient.dbbAssessment.maxDaysAllowed >= 1 &&
      isWeekendOrFridayPickup)
  ) {
    return {
      patientId: patient.id,
      methadoneId: patient.methadoneId,
      fullName: patient.fullName,
      doseMg: patient.activePrescription.doseMg,
      phase: patient.phase,
      category: 'DOT_DBB',
      source: 'Dijadualkan',
      detailLabel:
        patient.dbbAssessment?.eligible
          ? `Jadual DOT + DBB (Layak maks ${patient.dbbAssessment.maxDaysAllowed} btl)`
          : 'Jadual Regimen DOT & DBB',
      targetPage: 'dbb',
    };
  }

  if (isPrescriptionExpired(patient.activePrescription.expiryDate, dateIso)) {
    return {
      patientId: patient.id,
      methadoneId: patient.methadoneId,
      fullName: patient.fullName,
      doseMg: patient.activePrescription.doseMg,
      phase: patient.phase,
      category: 'LAIN_LAIN',
      source: 'Dijadualkan',
      detailLabel: 'Perlu Semakan Preskripsi Tamat (Pegawai Perubatan)',
      targetPage: 'patients',
    };
  }

  return {
    patientId: patient.id,
    methadoneId: patient.methadoneId,
    fullName: patient.fullName,
    doseMg: patient.activePrescription.doseMg,
    phase: patient.phase,
    category: 'DOT',
    source: 'Dijadualkan',
    detailLabel: `Jadual DOT Harian (${patient.activePrescription.doseMg} mg)`,
    targetPage: 'dot',
  };
}

export function compileMonthlyTreatmentCalendar(
  db: MtmsDatabase,
  year: number,
  month: number,
  todayIso: string,
): MonthlyTreatmentCalendarData {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leadingEmptyCells = getMondayBasedWeekday(year, month, 1);
  const monthStr = String(month).padStart(2, '0');
  const monthLabel = `${MALAY_MONTHS[month - 1] || monthStr} ${year}`;

  const patientMap = new Map(db.patients.map((p) => [p.id, p]));
  const activePatients = db.patients.filter((p) => p.status === 'Aktif');

  const days: CalendarDaySummary[] = [];
  const monthlyTotals = {
    totalPatientDays: 0,
    DOT: 0,
    DOT_DBB: 0,
    SPLIT_DOSE: 0,
    LAIN_LAIN: 0,
    activeDatesCount: 0,
  };

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStr = String(day).padStart(2, '0');
    const dateIso = `${year}-${monthStr}-${dayStr}`;
    const weekdayIndex = getMondayBasedWeekday(year, month, day);
    const isToday = dateIso === todayIso;
    const isPast = dateIso < todayIso;
    const isWeekend = weekdayIndex >= 5;

    // Group actual records matching dateIso (dispensed or covered by DBB/TCA range)
    const recordsByPatient = new Map<string, DispensingRecord[]>();
    for (const rec of db.dispensingRecords) {
      const coversDate =
        rec.dispensedDate === dateIso ||
        (Boolean(rec.coverageStartDate) &&
          Boolean(rec.coverageEndDate) &&
          rec.coverageStartDate <= dateIso &&
          rec.coverageEndDate >= dateIso);
      if (!coversDate) continue;
      const list = recordsByPatient.get(rec.patientId) || [];
      list.push(rec);
      recordsByPatient.set(rec.patientId, list);
    }

    const entries: CalendarPatientEntry[] = [];
    const seenPatients = new Set<string>();

    for (const [patientId, recs] of recordsByPatient.entries()) {
      const entry = classifyRecordsForPatientOnDate(
        recs,
        patientMap.get(patientId),
      );
      if (entry) {
        entries.push(entry);
        seenPatients.add(patientId);
      }
    }

    // For today & future dates in the month, project expected treatments for active patients not yet recorded
    if (dateIso >= todayIso) {
      for (const patient of activePatients) {
        if (seenPatients.has(patient.id)) continue;
        if (patient.startDate > dateIso) continue;
        entries.push(
          projectPatientScheduleForDate(patient, dateIso, weekdayIndex),
        );
        seenPatients.add(patient.id);
      }
    }

    const counts = {
      DOT: 0,
      DOT_DBB: 0,
      SPLIT_DOSE: 0,
      LAIN_LAIN: 0,
    };

    for (const item of entries) {
      counts[item.category] += 1;
    }

    const totalCount =
      counts.DOT + counts.DOT_DBB + counts.SPLIT_DOSE + counts.LAIN_LAIN;

    // Sort entries cleanly by category priority then methadoneId
    const order: Record<CalendarTreatmentCategory, number> = {
      DOT: 1,
      DOT_DBB: 2,
      SPLIT_DOSE: 3,
      LAIN_LAIN: 4,
    };
    entries.sort((a, b) => {
      if (order[a.category] !== order[b.category]) {
        return order[a.category] - order[b.category];
      }
      return a.methadoneId.localeCompare(b.methadoneId);
    });

    monthlyTotals.totalPatientDays += totalCount;
    monthlyTotals.DOT += counts.DOT;
    monthlyTotals.DOT_DBB += counts.DOT_DBB;
    monthlyTotals.SPLIT_DOSE += counts.SPLIT_DOSE;
    monthlyTotals.LAIN_LAIN += counts.LAIN_LAIN;
    if (totalCount > 0) {
      monthlyTotals.activeDatesCount += 1;
    }

    days.push({
      dateIso,
      dayNumber: day,
      weekdayIndex,
      isToday,
      isPast,
      isWeekend,
      totalCount,
      counts,
      entries,
    });
  }

  return {
    year,
    month,
    monthLabel,
    leadingEmptyCells,
    days,
    monthlyTotals,
  };
}
