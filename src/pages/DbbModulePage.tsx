import React, { useEffect, useMemo, useState } from 'react';
import { PackageCheck, Printer, ShieldAlert, ShieldCheck } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { BottleReturnConsentSlipPrint } from '../components/dbb/BottleReturnConsentSlipPrint';
import {
  DbbBypassApprovalPanel,
  type SlipPreviewPayload,
} from '../components/dbb/DbbBypassApprovalPanel';
import { DbbContractModal } from '../components/dbb/DbbContractModal';
import { DbbStabilityChecklist } from '../components/dbb/DbbStabilityChecklist';
import { PoisonActLabelPreview } from '../components/dbb/PoisonActLabelPreview';
import { PrintPreviewModal } from '../components/documents/PrintPreviewModal';
import { DBB_MAX_BOTTLES, DBB_MIN_BOTTLES } from '../constants/sopDefaults';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useFacilitySettings } from '../hooks/useFacilitySettings';
import { useToast } from '../hooks/useToast';
import { dispenseDbbSupply, saveDbbAssessment } from '../services/dbbService';
import { getCurrentLedgerBalanceMl } from '../services/ledgerService';
import { recordOfficialDocumentIssued } from '../services/reportsService';
import type { DbbAssessment, DbbMode, DispensingRecord } from '../types';
import { calculateDbbDispensing } from '../utils/dbbCalculator';
import { evaluatePatientDbbEligibility } from '../utils/dbbEligibility';
import {
  addDaysToIsoDate,
  formatShortDate,
  getTodayIsoDate,
  isPrescriptionExpired,
} from '../utils/dateFormatters';

export const DbbModulePage: React.FC = () => {
  const { db, updateDb, setActivePage } = useAppContext();
  const { session, permissions } = useAuth();
  const { facility, sopConfig } = useFacilitySettings();
  const { showToast } = useToast();

  const activePatients = db.patients.filter((p) => p.status === 'Aktif');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    activePatients[0]?.id || '',
  );
  const [activeTab, setActiveTab] = useState<'dispens' | 'kelayakan' | 'bypass'>(
    'dispens',
  );
  const [days, setDays] = useState(1);
  const [mode, setMode] = useState<DbbMode>('Standard');
  const [dilutionMl, setDilutionMl] = useState(50);
  const [startDate, setStartDate] = useState(
    addDaysToIsoDate(getTodayIsoDate(), 1),
  );
  const [notes, setNotes] = useState('');
  const [lastRecord, setLastRecord] = useState<DispensingRecord | null>(null);
  const [contractOpen, setContractOpen] = useState(false);
  const [slipPreview, setSlipPreview] = useState<SlipPreviewPayload | null>(null);

  useEffect(() => {
    if (
      activePatients.length > 0 &&
      !activePatients.some((p) => p.id === selectedPatientId)
    ) {
      setSelectedPatientId(activePatients[0].id);
    }
  }, [activePatients, selectedPatientId]);

  const patient =
    activePatients.find((p) => p.id === selectedPatientId) || null;

  const today = getTodayIsoDate();
  const currentLedgerMl = getCurrentLedgerBalanceMl(db.psychotropicLedger);

  const dbbEval = useMemo(() => {
    if (!patient) return null;
    return evaluatePatientDbbEligibility(
      patient,
      db.dispensingRecords,
      db.urineTests,
      today,
    );
  }, [patient, db.dispensingRecords, db.urineTests, today]);

  const expired = patient
    ? isPrescriptionExpired(patient.activePrescription.expiryDate, today)
    : false;

  const standardMaxBottles =
    patient && dbbEval
      ? Math.min(
          DBB_MAX_BOTTLES,
          patient.dbbAssessment?.maxDaysAllowed ?? 0,
          dbbEval.maxEligibleBottles,
        )
      : 0;
  const standardEligible =
    Boolean(patient?.dbbAssessment?.eligible) &&
    !expired &&
    Boolean(dbbEval?.isEligibleByLaw) &&
    standardMaxBottles >= DBB_MIN_BOTTLES;

  const activeBypass = !expired ? dbbEval?.activeBypass ?? null : null;
  const usingBypass = !standardEligible && Boolean(activeBypass);

  const maxAllowedBottles = usingBypass && activeBypass
    ? Math.min(DBB_MAX_BOTTLES, activeBypass.requestedBottles)
    : standardEligible
      ? standardMaxBottles
      : 0;

  const dbbEligible =
    !expired &&
    (standardEligible || usingBypass) &&
    maxAllowedBottles >= DBB_MIN_BOTTLES;

  // Untuk Split-Dose (2 botol/hari), had hari maksimum agar jumlah botol <= maxAllowedBottles (maks 6 botol)
  const maxDaysForSelectedMode =
    mode === 'Split-Dose'
      ? Math.max(1, Math.floor(Math.max(1, maxAllowedBottles) / 2))
      : Math.max(1, Math.min(DBB_MAX_BOTTLES, maxAllowedBottles || 1));

  useEffect(() => {
    if (usingBypass && activeBypass) {
      setStartDate(activeBypass.startDate);
      setDays(
        Math.min(
          maxDaysForSelectedMode,
          Math.max(DBB_MIN_BOTTLES, activeBypass.requestedBottles),
        ),
      );
      return;
    }
    setDays((prev) =>
      Math.min(maxDaysForSelectedMode, Math.max(DBB_MIN_BOTTLES, prev)),
    );
  }, [patient?.id, mode, maxDaysForSelectedMode, usingBypass, activeBypass?.approvedAt]);

  const calc = patient
    ? calculateDbbDispensing(
        patient.activePrescription.doseMg,
        days,
        mode,
        sopConfig.methadoneStrengthMgPerMl || 5,
      )
    : null;

  useEffect(() => {
    if (calc) {
      setDilutionMl(calc.recommendedDilutionPerBottleMl);
    }
  }, [calc?.recommendedDilutionPerBottleMl, patient?.id]);

  if (activePatients.length === 0) {
    return (
      <EmptyState
        title="Tiada Pesakit Aktif untuk Modul DBB"
        description="Daftar pesakit atau muatkan Data Demo untuk menggunakan Modul Dos Bawa Balik (Lampiran 12 & 13) dan Penjana Label Akta Racun 1952."
        actionLabel="Pergi ke Daftar Pesakit"
        onAction={() => setActivePage('patients')}
      />
    );
  }

  if (!patient || !calc || !dbbEval) return null;

  const bottleExceedsLimit =
    calc.bottleCount > DBB_MAX_BOTTLES ||
    (dbbEligible && calc.bottleCount > maxAllowedBottles);

  const handleSaveAssessment = (assessment: DbbAssessment) => {
    try {
      updateDb((prev) =>
        saveDbbAssessment(prev, session, patient.id, assessment),
      );
      showToast(
        'success',
        'Penilaian Lampiran 12 Disimpan',
        assessment.eligible
          ? `Kelayakan DBB diluluskan sehingga ${assessment.maxDaysAllowed} botol (${assessment.category}).`
          : 'Kelayakan DBB disimpan sebagai tidak layak / ditangguhkan.',
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal Menyimpan Kelayakan DBB',
        err instanceof Error ? err.message : 'Ralat.',
      );
    }
  };

  const handleDispenseDbb = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = dispenseDbbSupply(db, session, {
        patientId: patient.id,
        days,
        mode,
        dilutionPerBottleMl: calc.isDilutionExempt ? 0 : dilutionMl,
        startDate,
        notes,
        useBypass: usingBypass,
        bottleReturnAgreed: true,
      });
      updateDb(() => res.db);
      setLastRecord(res.record);
      showToast(
        'success',
        usingBypass ? 'Pendispensan Bypass DBB Berjaya' : 'Pendispensan DBB Berjaya',
        `${patient.fullName}: ${res.record.bottleCount} botol (${res.record.daysSupply} hari) · ${res.record.volumeMl} ml ditolak daripada Lejar.`,
      );
      setNotes('');
    } catch (err) {
      showToast(
        'error',
        'Pendispensan DBB Disekat',
        err instanceof Error ? err.message : 'Ralat pendispensan DBB.',
      );
    }
  };

  const handleOpenCurrentSlipPreview = () => {
    if (lastRecord && lastRecord.patientId === patient.id) {
      const recStart = lastRecord.coverageStartDate || startDate;
      const recEnd =
        lastRecord.coverageEndDate ||
        addDaysToIsoDate(recStart, Math.max(1, lastRecord.daysSupply) - 1);
      setSlipPreview({
        bottleCount: Math.min(DBB_MAX_BOTTLES, Math.max(1, lastRecord.bottleCount)),
        startDate: recStart,
        endDate: recEnd,
        returnDueDate:
          lastRecord.bottleReturnDueDate || addDaysToIsoDate(recEnd, 1),
        isBypass: Boolean(lastRecord.isBypassDbb),
        bypassReasonType: lastRecord.bypassReasonType,
        amalanReason: lastRecord.bypassAmalanReason,
        evidenceSummary: lastRecord.bypassEvidenceSummary,
        evidenceRefNo: lastRecord.bypassEvidenceRefNo,
        pharmacistName:
          lastRecord.bypassApprovedByPharmacist || lastRecord.dispensedBy,
      });
      return;
    }

    if (usingBypass && activeBypass) {
      setSlipPreview({
        bottleCount: Math.min(DBB_MAX_BOTTLES, Math.max(1, calc.bottleCount)),
        startDate,
        endDate: addDaysToIsoDate(startDate, Math.max(1, days) - 1),
        returnDueDate: addDaysToIsoDate(
          addDaysToIsoDate(startDate, Math.max(1, days) - 1),
          1,
        ),
        isBypass: true,
        bypassReasonType: activeBypass.reasonType,
        amalanReason: activeBypass.amalanReason,
        evidenceSummary: activeBypass.evidenceSummary,
        evidenceRefNo: activeBypass.evidenceReferenceNo,
        pharmacistName: activeBypass.approvedByPharmacistName,
        pharmacistRegNo: activeBypass.approvedByPharmacistRegNo,
        verifiedByStaff: activeBypass.evidenceVerifiedByStaff,
      });
      return;
    }

    const previewEnd = addDaysToIsoDate(startDate, Math.max(1, days) - 1);
    setSlipPreview({
      bottleCount: Math.min(DBB_MAX_BOTTLES, Math.max(1, calc.bottleCount)),
      startDate,
      endDate: previewEnd,
      returnDueDate: addDaysToIsoDate(previewEnd, 1),
      isBypass: false,
      pharmacistName:
        session?.role === 'Pegawai Farmasi' ? session.fullName : undefined,
    });
  };

  const handleConfirmSlipPrint = () => {
    if (slipPreview) {
      updateDb((prev) =>
        recordOfficialDocumentIssued(prev, session, {
          docType: 'Slip Pemulangan Botol DBB',
          patientId: patient.id,
          details: `${slipPreview.isBypass ? `Bypass DBB (${slipPreview.bypassReasonType || 'TCA / Peribadi'}) · ` : ''}${slipPreview.bottleCount} botol (${slipPreview.startDate}–${slipPreview.endDate}) · Wajib pulang botol pada ${slipPreview.returnDueDate}.`,
        }),
      );
    }
    setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-700">
            Pilih Pesakit:
          </label>
          <select
            value={patient.id}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setLastRecord(null);
            }}
            className="min-w-[260px] rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium"
          >
            {activePatients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.methadoneId} — {p.fullName} ({p.activePrescription.doseMg} mg)
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-2">
            {expired ? (
              <StatusBadge tone="danger" label="Preskripsi Tamat (DBB Dikunci)" />
            ) : usingBypass && activeBypass ? (
              <StatusBadge
                tone="info"
                label={`Bypass Farmasi (${activeBypass.reasonType}) · Maks ${maxAllowedBottles} Botol`}
              />
            ) : dbbEligible ? (
              <StatusBadge
                tone="success"
                label={`Layak DBB · Maks ${maxAllowedBottles} Botol`}
              />
            ) : patient.dbbAssessment?.revokedReason ||
              dbbEval.latestPositiveUrineDate ? (
              <StatusBadge
                tone="danger"
                label={`DBB Ditarik Balik (${dbbEval.streakDays}/90 Hari)`}
              />
            ) : (
              <StatusBadge
                tone="warning"
                label={
                  dbbEval.isEligibleByLaw
                    ? `Perlu Kelulusan Lamp. 12 (Layak ${dbbEval.maxEligibleBottles} Botol)`
                    : `Belum Layak (${dbbEval.streakDays}/90h · ${dbbEval.totalCleanUrineInCycle}/3 Urin)`
                }
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('dispens')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'dispens'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pendispensan &amp; Label
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kelayakan')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'kelayakan'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kelayakan (Lamp. 12 &amp; 13)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bypass')}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'bypass'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bypass Farmasi
          </button>
        </div>
      </div>

      {activeTab === 'kelayakan' ? (
        <DbbStabilityChecklist
          patient={patient}
          onSaveAssessment={handleSaveAssessment}
          onOpenContractModal={() => setContractOpen(true)}
        />
      ) : activeTab === 'bypass' ? (
        <DbbBypassApprovalPanel
          patient={patient}
          dbbEval={dbbEval}
          onGoToDispense={() => setActiveTab('dispens')}
          onOpenSlipPreview={(payload) => setSlipPreview(payload)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="no-print lg:col-span-7 space-y-4">
            {expired && (
              <div className="rounded-xl border border-rose-200 bg-[#FFF1F2] p-4 text-rose-950">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
                  <div>
                    <p className="text-sm font-semibold">
                      Pemberian DBB terbatal secara automatik — Preskripsi telah tamat tempoh.
                    </p>
                    <p className="mt-1 text-xs text-rose-800">
                      Preskripsi tamat pada{' '}
                      <span className="font-mono-tabular font-semibold">
                        {formatShortDate(patient.activePrescription.expiryDate)}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              </div>
            )}

            {!expired && usingBypass && activeBypass && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2 font-semibold text-[#0F766E]">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      Bypass Kelulusan DBB Aktif ({activeBypass.reasonType} · Maks {activeBypass.requestedBottles} Botol)
                    </span>
                  </div>
                  <p className="text-slate-700">
                    Bukti disahkan oleh {activeBypass.evidenceVerifiedByStaff}:{' '}
                    <strong>{activeBypass.evidenceSummary}</strong> · Keizinan Pegawai Farmasi:{' '}
                    <strong>{activeBypass.approvedByPharmacistName}</strong> · Wajib pulang botol pada{' '}
                    <span className="font-mono-tabular font-semibold">
                      {formatShortDate(activeBypass.bottleReturnDueDate)}
                    </span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('bypass')}
                  className="whitespace-nowrap rounded-lg border border-teal-300 bg-white px-3 py-1.5 font-medium text-[#0F766E] hover:bg-teal-50"
                >
                  Semak Butiran Bypass
                </button>
              </div>
            )}

            {!expired && !dbbEligible && (
              <div
                className={`rounded-xl border p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${
                  patient.dbbAssessment?.revokedReason ||
                  dbbEval.latestPositiveUrineDate
                    ? 'border-rose-200 bg-[#FFF1F2] text-rose-950'
                    : 'border-amber-200 bg-[#FFFBEB] text-amber-950'
                }`}
              >
                <div className="space-y-1 flex-1 min-w-[220px]">
                  <p className="font-semibold">
                    {patient.dbbAssessment?.revokedReason
                      ? 'Kelayakan DBB Ditarik Balik — Kitaran 90 Hari Ditetap Semula'
                      : !dbbEval.isEligibleByLaw
                        ? 'Belum Memenuhi Syarat DBB (90 Hari & 3 Urin Negatif)'
                        : 'Sahkan Kelulusan Lampiran 12'}
                  </p>
                  <p>
                    {patient.dbbAssessment?.revokedReason ||
                      dbbEval.blockingReasons[0] ||
                      `Layak sehingga ${dbbEval.maxEligibleBottles} botol. Lengkapkan Lampiran 12.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('bypass')}
                    className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Bypass Farmasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('kelayakan')}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-medium text-white ${
                      patient.dbbAssessment?.revokedReason ||
                      dbbEval.latestPositiveUrineDate
                        ? 'bg-[#E11D48] hover:bg-rose-700'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    Lampiran 12
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleDispenseDbb}
              className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div className="flex items-center gap-2">
                  <PackageCheck className="h-5 w-5 text-[#0F766E]" />
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Pendispensan Dos Bawa Balik (DBB)
                  </h3>
                </div>
                <span className="font-mono-tabular text-[11px] font-medium text-slate-500">
                  Min {DBB_MIN_BOTTLES} · Maks {DBB_MAX_BOTTLES} Botol
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Bilangan Hari / Bekalan (Maks {maxAllowedBottles || 1} Botol)
                  </label>
                  <input
                    type="number"
                    min={DBB_MIN_BOTTLES}
                    max={maxDaysForSelectedMode}
                    disabled={!dbbEligible || !permissions.canDispenseDbb}
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Mod Pendispensan
                  </label>
                  <select
                    disabled={!dbbEligible || !permissions.canDispenseDbb}
                    value={mode}
                    onChange={(e) => setMode(e.target.value as DbbMode)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm disabled:bg-slate-50"
                  >
                    <option value="Standard">Standard DBB (1 botol/hari)</option>
                    <option value="Mod Ramadan">Mod Ramadan (Sahur · 1 botol/hari)</option>
                    <option value="Split-Dose">Split-Dose (2 botol/hari)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Tarikh Mula Bekalan
                  </label>
                  <input
                    type="date"
                    disabled={!dbbEligible || !permissions.canDispenseDbb}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] bg-slate-50 p-4 text-xs space-y-2">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <span className="text-slate-500">Bilangan Botol DBB</span>
                    <p
                      className={`font-mono-tabular text-sm font-bold ${
                        bottleExceedsLimit ? 'text-[#E11D48]' : 'text-slate-900'
                      }`}
                    >
                      {calc.bottleCount} botol
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Sirap / Botol</span>
                    <p className="font-mono-tabular text-sm font-bold text-slate-900">
                      {calc.syrupPerUnitMl} ml
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Jumlah Sirap (Lejar)</span>
                    <p className="font-mono-tabular text-sm font-bold text-[#0F766E]">
                      {calc.totalSyrupMl} ml
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Baki Lejar Live</span>
                    <p
                      className={`font-mono-tabular text-sm font-bold ${
                        currentLedgerMl - calc.totalSyrupMl < 0
                          ? 'text-[#E11D48]'
                          : 'text-slate-900'
                      }`}
                    >
                      {currentLedgerMl.toFixed(2)} →{' '}
                      {Number((currentLedgerMl - calc.totalSyrupMl).toFixed(2)).toFixed(2)} ml
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Pencairan / Botol</span>
                    <p className="font-mono-tabular text-sm font-bold text-slate-900">
                      {calc.isDilutionExempt
                        ? 'Dikecualikan (>6h)'
                        : `${dilutionMl} ml`}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600">
                  {calc.ruleExplanation}
                </p>
              </div>

              {!calc.isDilutionExempt && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Isipadu Pencairan Setiap Botol (ml · Min{' '}
                    {calc.recommendedDilutionPerBottleMl} ml)
                  </label>
                  <input
                    type="number"
                    min={calc.recommendedDilutionPerBottleMl}
                    max={150}
                    disabled={!dbbEligible || !permissions.canDispenseDbb}
                    value={dilutionMl}
                    onChange={(e) => setDilutionMl(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Catatan Farmasi
                </label>
                <input
                  type="text"
                  disabled={!dbbEligible || !permissions.canDispenseDbb}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="cth: Botol kosong terdahulu telah dipulangkan."
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={handleOpenCurrentSlipPreview}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>Slip Pemulangan Botol</span>
                </button>
                <button
                  type="submit"
                  disabled={
                    !dbbEligible ||
                    !permissions.canDispenseDbb ||
                    bottleExceedsLimit
                  }
                  className="whitespace-nowrap rounded-lg bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Dispens DBB &amp; Tolak Lejar
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <PoisonActLabelPreview
              patient={patient}
              record={lastRecord}
              previewDoseMg={calc.doseMg}
              previewSyrupMl={calc.syrupPerUnitMl}
              previewDilutionMl={dilutionMl}
              previewIsExempt={calc.isDilutionExempt}
              previewMode={mode}
              previewDays={days}
              previewBottleCount={calc.bottleCount}
            />
          </div>
        </div>
      )}

      <DbbContractModal
        open={contractOpen}
        patient={patient}
        onClose={() => setContractOpen(false)}
      />

      <PrintPreviewModal
        isOpen={slipPreview !== null}
        onClose={() => setSlipPreview(null)}
        onConfirmPrint={handleConfirmSlipPrint}
        title="SLIP PERSETUJUAN MENGEMBALIKAN BOTOL DOS BAWA BALIK (DBB) YANG TELAH DIBEKALKAN"
        documentCode="SLIP PEMULANGAN BOTOL DBB"
        referenceNumber={`${facility.facilityCode || 'KKM'}/DBB-SLIP/${today.slice(0, 7).replace('-', '')}/${patient.methadoneId}`}
        includeLetterhead
        confirmLabel="Sahkan & Cetak / Simpan PDF"
      >
        {slipPreview && (
          <BottleReturnConsentSlipPrint
            hideHeader
            patient={patient}
            bottleCount={slipPreview.bottleCount}
            doseMg={calc.doseMg}
            syrupPerBottleMl={calc.syrupPerUnitMl}
            dilutionPerBottleMl={calc.isDilutionExempt ? 0 : dilutionMl}
            startDate={slipPreview.startDate}
            endDate={slipPreview.endDate}
            returnDueDate={slipPreview.returnDueDate}
            isBypass={slipPreview.isBypass}
            bypassReasonType={slipPreview.bypassReasonType}
            amalanReason={slipPreview.amalanReason}
            evidenceSummary={slipPreview.evidenceSummary}
            evidenceRefNo={slipPreview.evidenceRefNo}
            pharmacistName={slipPreview.pharmacistName}
            pharmacistRegNo={slipPreview.pharmacistRegNo}
            verifiedByStaff={slipPreview.verifiedByStaff}
          />
        )}
      </PrintPreviewModal>
    </div>
  );
};
