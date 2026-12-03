import React from 'react';
import { Users, ClipboardCheck, PackageCheck, Plus, Calendar } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useFacilitySettings } from '../../hooks/useFacilitySettings';
import { getTodayIsoDate } from '../../utils/dateFormatters';

interface NurseQuickActionPanelProps {
  onOpenRegister: () => void;
  onNavigatePage: (page: 'dot' | 'dbb' | 'patients' | 'screening') => void;
}

export const NurseQuickActionPanel: React.FC<NurseQuickActionPanelProps> = ({
  onOpenRegister,
  onNavigatePage,
}) => {
  const { db } = useAppContext();
  const { sopConfig } = useFacilitySettings();
  const today = getTodayIsoDate();

  const activePatientsCount = db.patients.filter((p) => p.status === 'Aktif').length;

  // Count today's dispensing / DOT / DBB records
  const todayRecords = db.dispensingRecords.filter((r) => r.dispensedDate === today);
  const dotCount = todayRecords.filter((r) => r.dispensingType === 'DOT').length;
  const dbbCount = todayRecords.filter((r) => r.dispensingType === 'DBB').length;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Panel Tindakan Pantas &amp; Sesi Hari Ini
          </h2>
          <p className="text-xs text-slate-500">
            Pengurusan Operasi Harian DOT / DBB &amp; Pendaftaran Pesakit
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenRegister}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
          >
            <Plus className="h-4 w-4" />
            <span>Daftar Pesakit Baru</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-slate-50 p-4">
          <div className="rounded-lg bg-teal-100 p-2.5 text-[#0F766E]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Pesakit Aktif</p>
            <p className="text-lg font-bold text-slate-900 font-mono-tabular">
              {activePatientsCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-slate-50 p-4">
          <div className="rounded-lg bg-blue-100 p-2.5 text-blue-600">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Selesai DOT Hari Ini</p>
            <p className="text-lg font-bold text-slate-900 font-mono-tabular">
              {dotCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-slate-50 p-4">
          <div className="rounded-lg bg-purple-100 p-2.5 text-purple-600">
            <PackageCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Selesai DBB Hari Ini</p>
            <p className="text-lg font-bold text-slate-900 font-mono-tabular">
              {dbbCount}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-slate-50 p-4">
          <div className="rounded-lg bg-amber-100 p-2.5 text-amber-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Had EKG / SOP</p>
            <p className="text-sm font-bold text-slate-900 font-mono-tabular">
              {sopConfig.ekgThresholdMg} mg
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 pt-2">
        <button
          type="button"
          onClick={() => onNavigatePage('dot')}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Buka Kaunter DOT
        </button>
        <button
          type="button"
          onClick={() => onNavigatePage('dbb')}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Pengurusan DBB &amp; Bypass
        </button>
        <button
          type="button"
          onClick={() => onNavigatePage('patients')}
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Senarai Daftar Pesakit
        </button>
      </div>
    </div>
  );
};
