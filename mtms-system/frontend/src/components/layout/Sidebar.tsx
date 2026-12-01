import React from 'react';
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../hooks/useAuth';
import { useFacilitySettings } from '../../hooks/useFacilitySettings';
import type { AppPageId } from '../../types';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: AppPageId;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Papan Pemuka',
    subtitle: 'Ringkasan harian',
    icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'dot',
    label: 'Kaunter DOT',
    subtitle: 'Pendispensan harian',
    icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'dbb',
    label: 'Dos Bawa Balik (DBB)',
    subtitle: 'Lampiran 12 & 13',
    icon: <PackageCheck className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'patients',
    label: 'Daftar Pesakit',
    subtitle: 'Profil & preskripsi',
    icon: <Users className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'screening',
    label: 'Saringan & Makmal',
    subtitle: '5-Strip, LFT, TB & EKG',
    icon: <Activity className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'ledger',
    label: 'Lejar Psikotropik',
    subtitle: 'Lampiran 22 (Dakwat Merah/Hitam)',
    icon: <BookOpen className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'reports',
    label: 'Laporan & Dokumen',
    subtitle: 'Reten 24A/24B, Insiden & Audit',
    icon: <FileBarChart2 className="h-4 w-4 shrink-0" />,
  },
  {
    id: 'settings',
    label: 'Tetapan Sistem',
    subtitle: 'Fasiliti, Staf & SOP',
    icon: <Settings className="h-4 w-4 shrink-0" />,
    adminOnly: true,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
}) => {
  const { activePage, setActivePage } = useAppContext();
  const { session, permissions, logout } = useAuth();
  const { facility } = useFacilitySettings();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || permissions.canAccessSettings,
  );

  const handleSelect = (page: AppPageId) => {
    setActivePage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E8F0]">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-sm font-bold text-white">
              M
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold tracking-tight text-slate-900">
                MTMS KKM
              </p>
              <p className="truncate text-[11px] text-slate-500 font-mono-tabular">
                {facility.facilityCode}
              </p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'bg-[#0F766E] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className={isActive ? 'text-white' : 'text-slate-500'}>
                {item.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium leading-tight whitespace-nowrap">
                  {item.label}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] ${
                    isActive ? 'text-teal-100' : 'text-slate-400'
                  }`}
                >
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#E2E8F0] p-4">
        <div className="mb-3 min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {session?.fullName}
          </p>
          <p className="truncate text-xs text-slate-500">{session?.role}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Log Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-[264px] shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 h-full w-[272px] max-w-[85vw]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
