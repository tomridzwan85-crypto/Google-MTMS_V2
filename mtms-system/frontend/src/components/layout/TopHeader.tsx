import React from 'react';
import { Menu } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useFacilitySettings } from '../../hooks/useFacilitySettings';
import { formatMalayDate, getTodayIsoDate } from '../../utils/dateFormatters';
import type { AppPageId } from '../../types';

const PAGE_TITLES: Record<AppPageId, string> = {
  dashboard: 'Papan Pemuka Klinikal',
  dot: 'Kaunter Pendispensan Harian (DOT)',
  dbb: 'Modul Dos Bawa Balik (DBB)',
  patients: 'Daftar & Profil Pesakit',
  screening: 'Saringan Dadah, Makmal & Susulan',
  ledger: 'Lejar Bahan Psikotropik (Lampiran 22)',
  reports: 'Reten Bulanan, Insiden & Dokumen Rasmi',
  settings: 'Tetapan Sistem & Pentadbiran',
};

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ onOpenMobileMenu }) => {
  const { activePage, setActivePage } = useAppContext();
  const { facility } = useFacilitySettings();
  const today = formatMalayDate(getTodayIsoDate());

  return (
    <header
      data-app-header="true"
      className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 py-3 sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="rounded-lg border border-[#E2E8F0] p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-semibold text-slate-900 sm:text-lg">
            {PAGE_TITLES[activePage]}
          </h1>
          <p className="truncate text-xs text-slate-500">
            <span>{facility.facilityName}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{today}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {activePage !== 'dot' && (
          <button
            type="button"
            onClick={() => setActivePage('dot')}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#115E59]"
          >
            Buka Kaunter DOT
          </button>
        )}
      </div>
    </header>
  );
};
