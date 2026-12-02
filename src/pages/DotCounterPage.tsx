import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  PackageCheck,
  Search,
  ShieldAlert,
  Split,
} from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { DoctorOverrideModal } from '../components/dispensing/DoctorOverrideModal';
import { MissedDoseGuardrailBanner } from '../components/dispensing/MissedDoseGuardrailBanner';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useFacilitySettings } from '../hooks/useFacilitySettings';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';
import { useToast } from '../hooks/useToast';
import { dispenseRegimen } from '../services/dispensingService';
import { getCurrentLedgerBalanceMl } from '../services/ledgerService';
import type { RegimenCategory } from '../types';
import {
  addDaysToIsoDate,
  formatShortDate,
  getTodayIsoDate,
  isPrescriptionExpired,
} from '../utils/dateFormatters';
import { calculateDbbDispensing } from '../utils/dbbCalculator';
import { evaluatePatientDbbEligibility } from '../utils/dbbEligibility';
import {
  calculateMissedDays,
  evaluateMissedDoseGuardrail,
  hasDispensedDotToday,
} from '../utils/sopGuardrails';

const REGIMEN_OPTIONS: {
  id: RegimenCategory;
  shortTitle: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'DOT',
    shortTitle: '1. DOT',
    subtitle: 'Dos kaunter harian',
    icon: CheckCircle2,
  },
  {
    id: 'DOT & DBB (1-6 Botol)',
    shortTitle: '2. DOT & DBB',
    subtitle: 'Min 1 – Maks 6 botol',
    icon: PackageCheck,
  },
  {
    id: 'Split Dose',
    shortTitle: '3. Split Dose',
    subtitle: 'Pagi & Petang',
    icon: Split,
  },
  {
    id: 'Request Due to TCA other agency',
    shortTitle: '4. TCA Agensi Lain',
    subtitle: 'Bekalan temujanji luar',
    icon: Building2,
  },
];

export const DotCounterPage: React.FC = () => {
  const { db, updateDb, setActivePage } = useAppContext();
  const { session, permissions } = useAuth();
  const { sopConfig } = useFacilitySettings();
  const { showToast } = useToast();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [queueFilter, setQueueFilter] = useState<'all' | 'pending' | 'missed'>('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');

  const [regimen, setRegimen] = useState<RegimenCategory>('DOT');
  const [doseMg, setDoseMg] = useState<number>(0);
  const [dilutionMl, setDilutionMl] = useState<number>(
    sopConfig.minDotDilutionMl || 30,
  );
  // Regimen 2: DOT & DBB (1-6 Botol)
  const [dbbBottles, setDbbBottles] = useState<number>(1);
  const [dbbDilutionMl, setDbbDilutionMl] = useState<number>(50);
  // Regimen 3: Split Dose
  const [splitMorningMg, setSplitMorningMg] = useState<number>(15);
  const [splitEveningMg, setSplitEveningMg] = useState<number>(15);
  // Regimen 4: Request Due to TCA other agency
  const [tcaAgencyName, setTcaAgencyName] = useState('');
  const [tcaAppointmentDate, setTcaAppointmentDate] = useState(
    addDaysToIsoDate(getTodayIsoDate(), 1),
  );
  const [tcaReferenceNo, setTcaReferenceNo] = useState('');
  const [tcaBottlesCount, setTcaBottlesCount] = useState<number>(2);
  const [includeDotToday, setIncludeDotToday] = useState<boolean>(true);

  const [notes, setNotes] = useState('');
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);

  const today = getTodayIsoDate();
  const strength = sopConfig.methadoneStrengthMgPerMl || 5;
  const currentLedgerMl = getCurrentLedgerBalanceMl(db.psychotropicLedger);

  useKeyboardShortcut('/', () => {
    searchInputRef.current?.focus();
  });

  const activePatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qCompact = q.replace(/[-\s]/g, '');
    return db.patients
      .filter((p) => p.status === 'Aktif')
      .filter((p) => {
        const matchesSearch =
          !q ||
          p.methadoneId.toLowerCase().includes(q) ||
          p.fullName.toLowerCase().includes(q) ||
          p.icNumber.toLowerCase().includes(q) ||
          (qCompact.length > 0 &&
            p.icNumber.toLowerCase().replace(/[-\s]/g, '').includes(qCompact));
        if (!matchesSearch) return false;
        if (queueFilter === 'pending') {
          return !hasDispensedDotToday(p.id, db.dispensingRecords, today);
        }
        if (queueFilter === 'missed') {
          return calculateMissedDays(p.id, db.dispensingRecords, today) >= 3;
        }
        return true;
      });
  }, [db.patients, db.dispensingRecords, searchQuery, queueFilter, today]);

  useEffect(() => {
    if (
      activePatients.length > 0 &&
      !activePatients.some((p) => p.id === selectedPatientId)
    ) {
      setSelectedPatientId(activePatients[0].id);
    }
  }, [activePatients, selectedPatientId]);

  const selectedPatient =
    activePatients.find((p) => p.id === selectedPatientId) || null;

  const missedDays = selectedPatient
    ? calculateMissedDays(selectedPatient.id, db.dispensingRecords, today)
    : 0;

  const evaluation = selectedPatient
    ? evaluateMissedDoseGuardrail(
        missedDays,
        selectedPatient.activePrescription.doseMg,
        session?.role,
      )
    : null;

  const alreadyDispensedToday = selectedPatient
    ? hasDispensedDotToday(selectedPatient.id, db.dispensingRecords, today)
    : false;

  const prescriptionExpired = selectedPatient
    ? isPrescriptionExpired(selectedPatient.activePrescription.expiryDate, today)
    : false;

  useEffect(() => {
    if (selectedPatient && evaluation) {
      const targetDose = evaluation.suggestedDoseMg;
      setRegimen(selectedPatient.defaultRegimen || 'DOT');
      setDoseMg(targetDose);
      setDilutionMl(sopConfig.minDotDilutionMl || 30);

      const morning =
        selectedPatient.splitMorningMg &&
        selectedPatient.splitMorningMg < targetDose
          ? selectedPatient.splitMorningMg
          : Math.round(targetDose / 2 / 5) * 5 || Math.round(targetDose / 2);
      setSplitMorningMg(morning);
      setSplitEveningMg(Math.max(0, targetDose - morning));

      const defaultDilution =
        selectedPatient.activePrescription.doseMg <= 25 ? 30 : 50;
      setDbbDilutionMl(defaultDilution);
      setDbbBottles(
        Math.min(
          6,
          Math.max(1, selectedPatient.dbbAssessment?.maxDaysAllowed || 1),
        ),
      );
      setIncludeDotToday(!hasDispensedDotToday(selectedPatient.id, db.dispensingRecords, today));
      setTcaAgencyName('');
      setTcaReferenceNo('');
      setTcaBottlesCount(2);
      setTcaAppointmentDate(addDaysToIsoDate(today, 1));
      setNotes('');
    }
  }, [
    selectedPatient?.id,
    evaluation?.suggestedDoseMg,
    sopConfig.minDotDilutionMl,
  ]);

  const dbbEval = useMemo(() => {
    if (!selectedPatient) return null;
    return evaluatePatientDbbEligibility(
      selectedPatient,
      db.dispensingRecords,
      db.urineTests,
      today,
    );
  }, [selectedPatient, db.dispensingRecords, db.urineTests, today]);

  const standardDbbAllowed = Math.min(
    6,
    selectedPatient?.dbbAssessment?.maxDaysAllowed || 0,
    dbbEval?.maxEligibleBottles || 0,
  );
  const standardDbbEligible =
    Boolean(selectedPatient?.dbbAssessment?.eligible) &&
    Boolean(dbbEval?.isEligibleByLaw) &&
    standardDbbAllowed >= 1;

  const activeBypass = !prescriptionExpired ? dbbEval?.activeBypass ?? null : null;
  const usingBypass = !standardDbbEligible && Boolean(activeBypass);

  const dbbAllowedMax = usingBypass && activeBypass
    ? Math.min(6, activeBypass.requestedBottles)
    : standardDbbEligible
      ? standardDbbAllowed
      : 0;
  const dbbEligible =
    !prescriptionExpired &&
    (standardDbbEligible || usingBypass) &&
    dbbAllowedMax >= 1;

  useEffect(() => {
    if (usingBypass && activeBypass) {
      setDbbBottles(Math.min(6, Math.max(1, activeBypass.requestedBottles)));
    }
  }, [selectedPatient?.id, usingBypass, activeBypass?.approvedAt]);

  const previewCalc = useMemo(() => {
    if (!selectedPatient) {
      return { totalSyrupMl: 0, totalBottles: 0, coverageLabel: '—' };
    }
    const dotSyrup = Number((doseMg / strength).toFixed(2));
    if (regimen === 'DOT') {
      return {
        totalSyrupMl: dotSyrup,
        totalBottles: 1,
        coverageLabel: `Hari ini (${formatShortDate(today)})`,
      };
    }
    if (regimen === 'DOT & DBB (1-6 Botol)') {
      const dbbCalc = calculateDbbDispensing(
        selectedPatient.activePrescription.doseMg,
        dbbBottles,
        'Standard',
        strength,
      );
      const start =
        usingBypass && activeBypass
          ? activeBypass.startDate
          : addDaysToIsoDate(today, 1);
      const end = addDaysToIsoDate(start, dbbBottles - 1);
      return {
        totalSyrupMl: Number((dotSyrup + dbbCalc.totalSyrupMl).toFixed(2)),
        totalBottles: 1 + dbbBottles,
        coverageLabel: `DOT hari ini + ${usingBypass ? 'Bypass DBB' : 'DBB'} ${formatShortDate(start)}–${formatShortDate(end)}`,
      };
    }
    if (regimen === 'Split Dose') {
      return {
        totalSyrupMl: dotSyrup,
        totalBottles: 2,
        coverageLabel: `Hari ini (2 bahagian: ${splitMorningMg}mg + ${splitEveningMg}mg)`,
      };
    }
    const tcaCalc = calculateDbbDispensing(
      selectedPatient.activePrescription.doseMg,
      tcaBottlesCount,
      'Standard',
      strength,
    );
    const total = includeDotToday
      ? Number((dotSyrup + tcaCalc.totalSyrupMl).toFixed(2))
      : tcaCalc.totalSyrupMl;
    const tcaStart = includeDotToday ? addDaysToIsoDate(today, 1) : tcaAppointmentDate;
    const tcaEnd = addDaysToIsoDate(tcaStart, Math.max(1, tcaBottlesCount) - 1);
    return {
      totalSyrupMl: total,
      totalBottles: (includeDotToday ? 1 : 0) + tcaBottlesCount,
      coverageLabel: `${includeDotToday ? 'DOT + ' : ''}TCA ${formatShortDate(tcaStart)}–${formatShortDate(tcaEnd)}`,
    };
  }, [
    selectedPatient,
    regimen,
    doseMg,
    strength,
    today,
    dbbBottles,
    splitMorningMg,
    splitEveningMg,
    tcaBottlesCount,
    includeDotToday,
    tcaAppointmentDate,
    usingBypass,
    activeBypass,
  ]);

  const executeDispense = (finalDoseMg: number, overrideReason?: string) => {
    if (!selectedPatient) return;
    try {
      const adjustedEvening =
        regimen === 'Split Dose'
          ? Math.max(5, finalDoseMg - splitMorningMg)
          : splitEveningMg;
      const adjustedMorning =
        regimen === 'Split Dose' && finalDoseMg !== doseMg
          ? Math.max(5, finalDoseMg - adjustedEvening)
          : splitMorningMg;

      const result = dispenseRegimen(db, session, {
        patientId: selectedPatient.id,
        regimenCategory: regimen,
        doseMg: finalDoseMg,
        dilutionMl,
        notes,
        overrideReason,
        dbbBottles,
        dbbDilutionMl,
        splitMorningDoseMg: adjustedMorning,
        splitEveningDoseMg: adjustedEvening,
        tcaAgencyName,
        tcaAppointmentDate,
        tcaReferenceNo,
        tcaBottlesCount,
        includeDotToday,
      });

      updateDb(() => result.db);
      setOverrideModalOpen(false);
      showToast(
        'success',
        `Pendispensan ${regimen} Berjaya`,
        `${selectedPatient.fullName}: ${result.totalVolumeMl} ml sirap telah direkodkan dan ditolak daripada Lejar Psikotropik.`,
      );
      setNotes('');
    } catch (err) {
      showToast(
        'error',
        'Pendispensan Disekat',
        err instanceof Error ? err.message : 'Gagal merekod pendispensan.',
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !evaluation) return;

    const needsTodayDot =
      regimen !== 'Request Due to TCA other agency' || includeDotToday;

    if (
      needsTodayDot &&
      (evaluation.severity === 'blocked_non_doctor' ||
        evaluation.severity === 'blocked_full')
    ) {
      if (
        evaluation.blockedForCurrentRole &&
        session?.role !== 'Pegawai Perubatan' &&
        session?.role !== 'Admin'
      ) {
        showToast(
          'error',
          'Memerlukan Pengesahan Doktor',
          'Hanya Pegawai Perubatan atau Admin boleh memberi kelulusan override bagi dos tertinggal ≥ 4 hari.',
        );
        return;
      }
      setOverrideModalOpen(true);
      return;
    }

    executeDispense(doseMg);
  };

  if (db.patients.filter((p) => p.status === 'Aktif').length === 0) {
    return (
      <EmptyState
        title="Tiada Pesakit Aktif di Kaunter DOT"
        description="Daftar pesakit baru atau muatkan Data Demo di Tetapan Sistem untuk menguji aliran pendispensan 4 kategori regimen & kawalan SOP KKM."
        actionLabel="Pergi ke Daftar Pesakit"
        onAction={() => setActivePage('patients')}
      />
    );
  }

  const allActiveCount = db.patients.filter((p) => p.status === 'Aktif').length;
  const doneTodayCount = db.patients.filter(
    (p) =>
      p.status === 'Aktif' &&
      hasDispensedDotToday(p.id, db.dispensingRecords, today),
  ).length;

  const dotStepBlockedByAlreadyDispensed =
    alreadyDispensedToday &&
    (regimen !== 'Request Due to TCA other agency' || includeDotToday);

  const dbbStepBlocked =
    regimen === 'DOT & DBB (1-6 Botol)' &&
    (!dbbEligible || !permissions.canDispenseDbb);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col max-h-[calc(100vh-140px)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID, No. KP atau Nama (/)"
            className="w-full rounded-lg border border-[#E2E8F0] py-2 pl-9 pr-3 text-sm focus:border-[#0F766E] focus:outline-none"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-[11px]">
            {[
              { id: 'all', label: `Semua (${allActiveCount})` },
              { id: 'pending', label: 'Menunggu' },
              { id: 'missed', label: 'Tercicir ≥3h' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setQueueFilter(item.id as 'all' | 'pending' | 'missed')
                }
                className={`whitespace-nowrap rounded-md px-2 py-1 font-medium transition-colors ${
                  queueFilter === item.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="font-mono-tabular text-[11px] font-medium text-emerald-700">
            {doneTodayCount}/{allActiveCount}
          </span>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {activePatients.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Tiada pesakit sepadan dengan penapis giliran semasa.
            </p>
          ) : (
            activePatients.map((p) => {
              const doneToday = hasDispensedDotToday(
                p.id,
                db.dispensingRecords,
                today,
              );
              const missed = calculateMissedDays(
                p.id,
                db.dispensingRecords,
                today,
              );
              const isSelected = p.id === selectedPatient?.id;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPatientId(p.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#0F766E] bg-teal-50/50'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {p.fullName}
                      </p>
                      <p className="mt-0.5 font-mono-tabular text-xs text-slate-500">
                        {p.methadoneId} · {p.icNumber}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                        {p.defaultRegimen || 'DOT'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-mono-tabular text-xs font-bold text-slate-900">
                        {p.activePrescription.doseMg} mg
                      </span>
                      {doneToday ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Selesai</span>
                        </span>
                      ) : missed >= 3 ? (
                        <span className="text-[11px] font-semibold text-rose-700">
                          Tercicir {missed}h
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>Menunggu</span>
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-8 space-y-5">
        {selectedPatient && evaluation ? (
          <>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                    <span className="font-semibold text-[#0F766E]">
                      {selectedPatient.methadoneId}
                    </span>
                    <span>·</span>
                    <span>{selectedPatient.icNumber}</span>
                    <span>·</span>
                    <span>Fasa {selectedPatient.phase}</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {selectedPatient.fullName}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge
                    tone={
                      missedDays >= 4
                        ? 'danger'
                        : missedDays === 3
                          ? 'warning'
                          : 'success'
                    }
                    label={`Tertinggal: ${missedDays} hari`}
                  />
                  {usingBypass && activeBypass ? (
                    <StatusBadge
                      tone="info"
                      label={`Bypass DBB Farmasi (${activeBypass.reasonType} · Maks ${dbbAllowedMax} Botol)`}
                    />
                  ) : (
                    dbbEligible && (
                      <StatusBadge
                        tone="info"
                        label={`Layak DBB (Maks ${dbbAllowedMax} Botol)`}
                      />
                    )
                  )}
                  {selectedPatient.activePrescription.doseMg >
                    sopConfig.ekgThresholdMg && (
                    <StatusBadge tone="info" label="Wajib EKG Tahunan" />
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-500">Dos Preskripsi Asal</span>
                  <p className="mt-1 font-mono-tabular text-base font-bold text-slate-900">
                    {selectedPatient.activePrescription.doseMg} mg
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Baki Lejar Semasa</span>
                  <p className="mt-1 font-mono-tabular text-base font-bold text-[#0F766E]">
                    {currentLedgerMl} ml
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Regimen Lalai</span>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedPatient.defaultRegimen || 'DOT'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Tamat Preskripsi</span>
                  <p
                    className={`mt-1 font-mono-tabular text-sm font-semibold ${
                      prescriptionExpired ? 'text-rose-700' : 'text-slate-900'
                    }`}
                  >
                    {formatShortDate(
                      selectedPatient.activePrescription.expiryDate,
                    )}
                  </p>
                </div>
              </div>
            </div>

            <MissedDoseGuardrailBanner
              evaluation={evaluation}
              alreadyDispensedToday={alreadyDispensedToday}
              prescriptionExpired={prescriptionExpired}
            />

            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-5"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  1. Kategori Regimen
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                  {REGIMEN_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = regimen === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegimen(opt.id)}
                        className={`rounded-lg border p-3 text-left transition-colors ${
                          active
                            ? 'border-[#0F766E] bg-teal-50/70'
                            : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-[#0F766E]' : 'text-slate-400'
                            }`}
                          />
                          <span
                            className={`text-xs font-semibold ${
                              active ? 'text-[#0F766E]' : 'text-slate-900'
                            }`}
                          >
                            {opt.shortTitle}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4 border-t border-[#E2E8F0] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  2. Dos &amp; Pencairan ({regimen})
                </p>

                {regimen === 'DOT & DBB (1-6 Botol)' && !dbbEligible && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-[#FFFBEB] p-3 text-xs text-amber-950">
                    <span>
                      {selectedPatient.dbbAssessment?.revokedReason ||
                        dbbEval?.blockingReasons[0] ||
                        'Pesakit belum layak DBB (Lampiran 12).'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActivePage('dbb')}
                      className="whitespace-nowrap rounded-lg bg-amber-600 px-3 py-1.5 font-medium text-white hover:bg-amber-700"
                    >
                      Buka Modul DBB
                    </button>
                  </div>
                )}

                {regimen === 'DOT & DBB (1-6 Botol)' &&
                  usingBypass &&
                  activeBypass && (
                    <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-xs text-slate-800 space-y-1">
                      <p className="font-semibold text-[#0F766E]">
                        Kelulusan Bypass DBB Aktif ({activeBypass.reasonType} · Maks {dbbAllowedMax} Botol)
                      </p>
                      <p>
                        Bukti: <strong>{activeBypass.evidenceSummary}</strong> · Keizinan Pegawai Farmasi:{' '}
                        <strong>{activeBypass.approvedByPharmacistName}</strong> · Wajib pulang botol pada{' '}
                        <span className="font-mono-tabular font-semibold">
                          {formatShortDate(activeBypass.bottleReturnDueDate)}
                        </span>.
                      </p>
                    </div>
                  )}

                {regimen === 'DOT & DBB (1-6 Botol)' &&
                  dbbEligible &&
                  !permissions.canDispenseDbb && (
                    <div className="rounded-lg border border-amber-200 bg-[#FFFBEB] p-3 text-xs text-amber-950">
                      Peranan anda ({session?.role}) tidak mempunyai kebenaran untuk mendispens Dos Bawa Balik (DBB). Sila serahkan kepada Pegawai Farmasi / PPP / Admin.
                    </div>
                  )}

                {regimen === 'DOT' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Dos DOT Diberi (mg) *
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={300}
                        step={5}
                        required
                        disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                        value={doseMg}
                        onChange={(e) => setDoseMg(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-base font-mono-tabular font-bold text-slate-900 disabled:bg-slate-50"
                      />
                      <p className="mt-1 font-mono-tabular text-[11px] text-slate-500">
                        Cadangan SOP: {evaluation.suggestedDoseMg} mg ({Number((doseMg / strength).toFixed(2))} ml sirap pekat)
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Isipadu Pencairan (ml) · Min {sopConfig.minDotDilutionMl} ml *
                      </label>
                      <input
                        type="number"
                        min={sopConfig.minDotDilutionMl}
                        max={150}
                        required
                        disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                        value={dilutionMl}
                        onChange={(e) => setDilutionMl(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-base font-mono-tabular font-semibold text-slate-900 disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                )}

                {regimen === 'DOT & DBB (1-6 Botol)' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Dos DOT Hari Ini (mg) *
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={300}
                          step={5}
                          required
                          disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                          value={doseMg}
                          onChange={(e) => setDoseMg(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-bold text-slate-900 disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Pencairan DOT (ml) *
                        </label>
                        <input
                          type="number"
                          min={sopConfig.minDotDilutionMl}
                          max={150}
                          required
                          disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                          value={dilutionMl}
                          onChange={(e) => setDilutionMl(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-semibold text-slate-900 disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Pencairan / Botol DBB (ml) *
                        </label>
                        <input
                          type="number"
                          min={selectedPatient.activePrescription.doseMg <= 25 ? 30 : 50}
                          max={150}
                          required
                          disabled={dbbStepBlocked || prescriptionExpired}
                          value={dbbDilutionMl}
                          onChange={(e) => setDbbDilutionMl(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-semibold text-slate-900 disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Bilangan Botol DBB (Min 1 botol &amp; Maks {dbbAllowedMax} botol) *
                      </label>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {[1, 2, 3, 4, 5, 6].map((cnt) => {
                          const overCap = cnt > dbbAllowedMax;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              disabled={overCap || dbbStepBlocked}
                              onClick={() => setDbbBottles(cnt)}
                              className={`whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-mono-tabular font-semibold transition-colors ${
                                dbbBottles === cnt
                                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                                  : 'border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50'
                              } disabled:cursor-not-allowed disabled:opacity-40`}
                            >
                              {cnt} Botol
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {regimen === 'Split Dose' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Dos Pagi — DOT Kaunter (mg) *
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={Math.max(5, doseMg - 5)}
                        step={5}
                        required
                        disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                        value={splitMorningMg}
                        onChange={(e) => {
                          const morning = Number(e.target.value);
                          setSplitMorningMg(morning);
                          setSplitEveningMg(Math.max(5, doseMg - morning));
                        }}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-bold text-slate-900 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Dos Petang/Malam (mg) *
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={Math.max(5, doseMg - 5)}
                        step={5}
                        required
                        disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                        value={splitEveningMg}
                        onChange={(e) => {
                          const evening = Number(e.target.value);
                          setSplitEveningMg(evening);
                          setSplitMorningMg(Math.max(5, doseMg - evening));
                        }}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-bold text-slate-900 disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Pencairan / Bahagian (ml) *
                      </label>
                      <input
                        type="number"
                        min={sopConfig.minDotDilutionMl}
                        max={150}
                        required
                        disabled={dotStepBlockedByAlreadyDispensed || prescriptionExpired}
                        value={dilutionMl}
                        onChange={(e) => setDilutionMl(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-semibold text-slate-900 disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                )}

                {regimen === 'Request Due to TCA other agency' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700">
                          Nama Agensi / Hospital / Klinik TCA *
                        </label>
                        <input
                          type="text"
                          required
                          disabled={prescriptionExpired}
                          value={tcaAgencyName}
                          onChange={(e) => setTcaAgencyName(e.target.value)}
                          placeholder="cth: Klinik Pakar Perubatan Hospital Melaka / AADK"
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#0F766E] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Tarikh Temujanji TCA *
                        </label>
                        <input
                          type="date"
                          required
                          disabled={prescriptionExpired}
                          value={tcaAppointmentDate}
                          onChange={(e) => setTcaAppointmentDate(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular focus:border-[#0F766E] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          No. Rujukan Surat / Kad TCA *
                        </label>
                        <input
                          type="text"
                          required
                          disabled={prescriptionExpired}
                          value={tcaReferenceNo}
                          onChange={(e) => setTcaReferenceNo(e.target.value)}
                          placeholder="cth: HM/TCA/2026-441"
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular focus:border-[#0F766E] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Bilangan Botol Bekalan TCA (1–14) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={14}
                          required
                          disabled={prescriptionExpired}
                          value={tcaBottlesCount}
                          onChange={(e) => setTcaBottlesCount(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Pencairan / Botol (ml)
                        </label>
                        <input
                          type="number"
                          min={
                            tcaBottlesCount > 6
                              ? 0
                              : selectedPatient.activePrescription.doseMg <= 25
                                ? 30
                                : 50
                          }
                          max={150}
                          disabled={prescriptionExpired || tcaBottlesCount > 6}
                          value={tcaBottlesCount > 6 ? 0 : dbbDilutionMl}
                          onChange={(e) => setDbbDilutionMl(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
                      <input
                        type="checkbox"
                        disabled={alreadyDispensedToday || prescriptionExpired}
                        checked={!alreadyDispensedToday && includeDotToday}
                        onChange={(e) => setIncludeDotToday(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-[#0F766E]"
                      />
                      <span>
                        Sertakan pendispensan DOT hari ini ({doseMg} mg) di kaunter sebelum pesakit menghadiri TCA.
                      </span>
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Catatan Pendispensan (Pilihan)
                  </label>
                  <input
                    type="text"
                    disabled={prescriptionExpired}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="cth: Pesakit minum di hadapan petugas dan berkumur air kosong."
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] bg-slate-50 p-3.5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <span className="text-slate-500">Jumlah Botol / Bahagian</span>
                    <p className="font-mono-tabular text-sm font-bold text-slate-900">
                      {previewCalc.totalBottles} unit
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Jumlah Ditolak Lejar</span>
                    <p className="font-mono-tabular text-sm font-bold text-[#0F766E]">
                      {previewCalc.totalSyrupMl.toFixed(2)} ml
                    </p>
                    {regimen === 'DOT & DBB (1-6 Botol)' && (
                      <p className="font-mono-tabular text-[11px] text-slate-500">
                        DOT {Number((doseMg / strength).toFixed(2)).toFixed(2)} + DBB{' '}
                        {Number((previewCalc.totalSyrupMl - doseMg / strength).toFixed(2)).toFixed(2)} ml
                      </p>
                    )}
                  </div>
                  <div>
                    <span className="text-slate-500">Baki Lejar Live Selepas Dos</span>
                    <p
                      className={`font-mono-tabular text-sm font-bold ${
                        currentLedgerMl - previewCalc.totalSyrupMl < 0
                          ? 'text-[#E11D48]'
                          : 'text-slate-900'
                      }`}
                    >
                      {currentLedgerMl.toFixed(2)} →{' '}
                      {Number(
                        (currentLedgerMl - previewCalc.totalSyrupMl).toFixed(2),
                      ).toFixed(2)}{' '}
                      ml
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Liputan Tarikh Bekalan</span>
                    <p className="font-medium text-slate-800">
                      {previewCalc.coverageLabel}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => setActivePage('reference')}
                  className="text-xs font-medium text-[#0F766E] hover:underline"
                >
                  Rujukan SOP &amp; Aliran Kerja
                </button>

                {(!alreadyDispensedToday &&
                  (regimen !== 'Request Due to TCA other agency' ||
                    includeDotToday)) &&
                (evaluation.severity === 'blocked_non_doctor' ||
                  evaluation.severity === 'blocked_full') ? (
                  session?.role === 'Pegawai Perubatan' ||
                  session?.role === 'Admin' ? (
                    <button
                      type="submit"
                      disabled={
                        dotStepBlockedByAlreadyDispensed ||
                        prescriptionExpired ||
                        dbbStepBlocked
                      }
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>Override Doktor &amp; Dispens</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>Perlu Pengesahan MO</span>
                    </button>
                  )
                ) : (
                  <button
                    type="submit"
                    disabled={
                      dotStepBlockedByAlreadyDispensed ||
                      prescriptionExpired ||
                      dbbStepBlocked
                    }
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Sahkan &amp; Dispens</span>
                  </button>
                )}
              </div>
            </form>
          </>
        ) : (
          <EmptyState
            title="Pilih Pesakit"
            description="Sila pilih pesakit aktif daripada senarai di sebelah kiri."
          />
        )}
      </div>

      <DoctorOverrideModal
        open={overrideModalOpen}
        patient={selectedPatient}
        evaluation={evaluation}
        proposedDoseMg={doseMg}
        onConfirm={(approvedDose, reason) =>
          executeDispense(approvedDose, reason)
        }
        onCancel={() => setOverrideModalOpen(false)}
      />
    </div>
  );
};
