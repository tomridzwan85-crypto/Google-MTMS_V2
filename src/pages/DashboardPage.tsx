import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileBarChart2,
  UserPlus,
  Users,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useFacilitySettings } from '../hooks/useFacilitySettings';
import {
  diffCalendarDays,
  formatShortDate,
  getTodayIsoDate,
} from '../utils/dateFormatters';
import { computePhaseScheduleSync } from '../utils/phaseScheduleSync';
import {
  getPatientAttentionFlags,
  hasDispensedDotToday,
} from '../utils/sopGuardrails';

export const DashboardPage: React.FC = () => {
  const { db, setActivePage } = useAppContext();
  const { sopConfig } = useFacilitySettings();
  const { permissions } = useAuth();

  const today = getTodayIsoDate();
  const dayOfMonth = Number(today.slice(8, 10));
  const showMonthlyReportReminder = dayOfMonth >= 1 && dayOfMonth <= 5;

  const activePatients = db.patients.filter((p) => p.status === 'Aktif');
  const dotTodayCount = activePatients.filter((p) =>
    hasDispensedDotToday(p.id, db.dispensingRecords, today),
  ).length;

  const attentionList = activePatients
    .map((patient) => ({
      patient,
      flags: getPatientAttentionFlags(
        patient,
        db.dispensingRecords,
        sopConfig.ekgThresholdMg,
        today,
      ),
    }))
    .filter((item) => item.flags.needsAttention);

  const missed3PlusCount = attentionList.filter(
    (a) => a.flags.missedDays >= 3,
  ).length;

  const expiringOrExpiredCount = attentionList.filter(
    (a) => a.flags.expired || a.flags.expiringSoon,
  ).length;

  // Phase 3: Screening & follow-up due tasks today
  const screeningTasks = activePatients.flatMap((patient) => {
    const tasks: {
      id: string;
      patientName: string;
      methadoneId: string;
      taskLabel: string;
      dueInfo: string;
      tone: 'warning' | 'danger' | 'info';
    }[] = [];

    const sync = computePhaseScheduleSync(
      patient,
      db.clinicalAssessments,
      db.urineTests,
      today,
    );

    if (sync.nextUrineDueDate <= today) {
      tasks.push({
        id: `urn_${patient.id}`,
        patientName: patient.fullName,
        methadoneId: patient.methadoneId,
        taskLabel: `Ujian Urin 5-Strip (${sync.urineScheduleType})`,
        dueInfo: `Tarikh perlu: ${formatShortDate(sync.nextUrineDueDate)}`,
        tone: 'warning',
      });
    }

    if (sync.nextDoctorDueDate <= today) {
      tasks.push({
        id: `doc_${patient.id}`,
        patientName: patient.fullName,
        methadoneId: patient.methadoneId,
        taskLabel: 'Susulan Klinikal Pegawai Perubatan',
        dueInfo: `Jadual: ${sync.doctorCadenceLabel}`,
        tone: 'info',
      });
    }

    if (sync.phaseMismatch) {
      tasks.push({
        id: `phs_${patient.id}`,
        patientName: patient.fullName,
        methadoneId: patient.methadoneId,
        taskLabel: `Segerak Fasa (${sync.currentPhase} → ${sync.suggestedPhase})`,
        dueInfo: `Minggu ${sync.treatmentWeek}`,
        tone: 'info',
      });
    }

    if (patient.activePrescription.doseMg > sopConfig.ekgThresholdMg) {
      const latestEkg = db.ekgRecords
        .filter((e) => e.patientId === patient.id)
        .sort((a, b) => b.testDate.localeCompare(a.testDate))[0];
      const ekgOverdue =
        !latestEkg || diffCalendarDays(today, latestEkg.testDate) > 365;
      if (ekgOverdue) {
        tasks.push({
          id: `ekg_${patient.id}`,
          patientName: patient.fullName,
          methadoneId: patient.methadoneId,
          taskLabel: `Wajib EKG Tahunan (Dos ${patient.activePrescription.doseMg} mg)`,
          dueInfo: latestEkg
            ? `Terakhir: ${formatShortDate(latestEkg.testDate)}`
            : 'Tiada rekod EKG',
          tone: 'danger',
        });
      }
    }

    return tasks;
  });

  return (
    <div className="space-y-6">
      {showMonthlyReportReminder && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-[#FFFBEB] p-4 text-amber-950">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
            <div>
              <p className="text-sm font-semibold">
                Peringatan Reten Bulanan KKM (1–5 Haribulan): Lampiran 24A &amp; 24B
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                Sila jana dan hantar reten bulanan ke Pejabat Kesihatan Daerah (PKD) sebelum 5 haribulan (JKN &lt; 10hb · KKM &lt; 15hb).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#115E59]"
          >
            <FileBarChart2 className="h-3.5 w-3.5" />
            <span>Buka Reten Bulanan</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Jumlah Pesakit Aktif
          </p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-slate-900">
            {activePatients.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Daripada {db.patients.length} pendaftaran kumulatif
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Kehadiran DOT Hari Ini
          </p>
          <p className="mt-2 font-mono-tabular text-3xl font-bold text-[#0F766E]">
            {dotTodayCount}{' '}
            <span className="text-base font-normal text-slate-400">
              / {activePatients.length}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pendispensan harian disahkan
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Amaran Dos Tertinggal (≥ 3 hari)
          </p>
          <p
            className={`mt-2 font-mono-tabular text-3xl font-bold ${
              missed3PlusCount > 0 ? 'text-[#E11D48]' : 'text-slate-900'
            }`}
          >
            {missed3PlusCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Memerlukan semakan SOP sebelum dos diberi
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Preskripsi Tamat / Hampir Tamat (≤ 7 hari)
          </p>
          <p
            className={`mt-2 font-mono-tabular text-3xl font-bold ${
              expiringOrExpiredCount > 0 ? 'text-[#F59E0B]' : 'text-slate-900'
            }`}
          >
            {expiringOrExpiredCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Perlu pembaharuan Pegawai Perubatan
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setActivePage('dot')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#115E59]"
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>Kaunter Pendispensan (DOT)</span>
        </button>
        {permissions.canRegisterPatient && (
          <button
            type="button"
            onClick={() => setActivePage('patients')}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <UserPlus className="h-4 w-4 text-[#0F766E]" />
            <span>Daftar Pesakit Baru</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActivePage('screening')}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Activity className="h-4 w-4 text-[#4F46E5]" />
          <span>Saringan &amp; Makmal</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Pesakit Perlu Perhatian Segera
              </h2>
              <p className="text-xs text-slate-500">
                Menyerlahkan dos tertinggal ≥ 3 hari, preskripsi tamat/hampir tamat, dan dos &gt; {sopConfig.ekgThresholdMg} mg (Wajib EKG Tahunan).
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#F59E0B]" />
          </div>

          {attentionList.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] py-10 text-center text-xs text-slate-500">
              Tiada pesakit memerlukan perhatian segera buat masa ini.
              {db.patients.length === 0 && (
                <p className="mt-1">
                  Petua: Admin boleh memuatkan Data Demo di Tetapan Sistem → Sandaran &amp; Data.
                </p>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Pesakit</th>
                    <th className="px-3 py-2.5 font-medium text-right">Dos</th>
                    <th className="px-3 py-2.5 font-medium">Amaran Klinikal</th>
                    <th className="px-3 py-2.5 font-medium text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attentionList.map(({ patient, flags }) => (
                    <tr key={patient.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3">
                        <p className="font-semibold text-slate-900">
                          {patient.fullName}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-slate-500">
                          {patient.methadoneId} · Fasa {patient.phase}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right font-mono-tabular font-semibold text-slate-900">
                        {patient.activePrescription.doseMg} mg
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {flags.missedDays >= 5 && (
                            <StatusBadge
                              tone="danger"
                              label={`Tertinggal ${flags.missedDays}h (Re-Induksi)`}
                            />
                          )}
                          {flags.missedDays === 4 && (
                            <StatusBadge
                              tone="danger"
                              label="Tertinggal 4h (Override Doktor)"
                            />
                          )}
                          {flags.missedDays === 3 && (
                            <StatusBadge
                              tone="warning"
                              label="Tertinggal 3h (Kurang Dos)"
                            />
                          )}
                          {flags.expired && (
                            <StatusBadge
                              tone="danger"
                              label="Preskripsi Tamat"
                            />
                          )}
                          {flags.expiringSoon && (
                            <StatusBadge
                              tone="warning"
                              label={`Tamat dlm ${flags.daysLeft}h`}
                            />
                          )}
                          {flags.requiresAnnualEkg && (
                            <StatusBadge
                              tone="info"
                              label="Wajib EKG Tahunan"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setActivePage('dot')}
                          className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#0F766E] hover:text-[#115E59]"
                        >
                          <span>Semak</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Tugasan Saringan &amp; Susulan Hari Ini
              </h2>
              <p className="text-xs text-slate-500">
                Disegerakkan mengikut fasa rawatan &amp; EKG &gt; {sopConfig.ekgThresholdMg} mg.
              </p>
            </div>
            <Users className="h-5 w-5 shrink-0 text-[#0F766E]" />
          </div>

          {screeningTasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] py-10 text-center text-xs text-slate-500">
              Semua tugasan saringan dan susulan klinikal berada dalam jadual.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {screeningTasks.slice(0, 10).map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-[#E2E8F0] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">
                      {t.patientName}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {t.methadoneId}
                    </span>
                  </div>
                  <StatusBadge tone={t.tone} label={t.taskLabel} />
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-mono-tabular">{t.dueInfo}</span>
                    <button
                      type="button"
                      onClick={() => setActivePage('screening')}
                      className="font-medium text-[#0F766E] hover:underline"
                    >
                      Buka Modul
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
