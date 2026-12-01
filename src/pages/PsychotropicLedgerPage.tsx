import React, { useState } from 'react';
import {
  CheckSquare,
  FileEdit,
  PackagePlus,
  Printer,
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { DailyCheckAndFoundModal } from '../components/ledger/DailyCheckAndFoundModal';
import { LedgerAmendmentModal } from '../components/ledger/LedgerAmendmentModal';
import { StockInModal } from '../components/ledger/StockInModal';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { useFacilitySettings } from '../hooks/useFacilitySettings';
import { useToast } from '../hooks/useToast';
import {
  addLedgerAmendmentNote,
  getCurrentLedgerBalanceMl,
  getSortedLedgerEntries,
  recordDailyCheckAndFound,
  recordLedgerStockIn,
} from '../services/ledgerService';
import type { PsychotropicLedgerEntry } from '../types';
import {
  formatShortDate,
  formatTimestampMY,
  getTodayIsoDate,
} from '../utils/dateFormatters';

export const PsychotropicLedgerPage: React.FC = () => {
  const { db, updateDb } = useAppContext();
  const { session, permissions } = useAuth();
  const { facility } = useFacilitySettings();
  const { showToast } = useToast();

  const [stockInOpen, setStockInOpen] = useState(false);
  const [checkFoundOpen, setCheckFoundOpen] = useState(false);
  const [amendEntry, setAmendEntry] = useState<PsychotropicLedgerEntry | null>(
    null,
  );

  const today = getTodayIsoDate();
  const sortedEntries = getSortedLedgerEntries(db.psychotropicLedger);
  const currentBalanceMl = getCurrentLedgerBalanceMl(sortedEntries);
  const currentBalanceMg = Number(
    (currentBalanceMl * (db.sopConfig.methadoneStrengthMgPerMl || 5)).toFixed(2),
  );

  const todayOutMl = sortedEntries
    .filter((e) => e.entryType === 'KELUAR' && e.entryDate === today)
    .reduce((acc, e) => acc + e.volumeMl, 0);

  const todayReconciliation = db.dailyReconciliations.find(
    (r) => r.date === today,
  );

  const handleStockIn = (payload: Parameters<typeof recordLedgerStockIn>[2]) => {
    try {
      updateDb((prev) => recordLedgerStockIn(prev, session, payload));
      setStockInOpen(false);
      showToast(
        'success',
        'Stok Masuk Direkodkan (Merah)',
        `+${payload.volumeMl} ml telah ditambah ke dalam Lejar Psikotropik.`,
      );
    } catch (err) {
      showToast(
        'error',
        'Ralat Stok Masuk',
        err instanceof Error ? err.message : 'Gagal merekod stok masuk.',
      );
    }
  };

  const handleAmend = (entryId: string, note: string) => {
    try {
      updateDb((prev) => addLedgerAmendmentNote(prev, session, entryId, note));
      setAmendEntry(null);
      showToast(
        'success',
        'Catatan Pindaan Disimpan',
        'Nota pindaan bertarikh telah direkodkan tanpa memadam entri asal.',
      );
    } catch (err) {
      showToast(
        'error',
        'Gagal Menyimpan Pindaan',
        err instanceof Error ? err.message : 'Ralat pindaan.',
      );
    }
  };

  const handleCheckAndFound = (
    physicalBalanceMl: number,
    varianceReason?: string,
  ) => {
    try {
      updateDb((prev) =>
        recordDailyCheckAndFound(prev, session, {
          physicalBalanceMl,
          varianceReason,
          date: today,
        }),
      );
      setCheckFoundOpen(false);
      showToast(
        'success',
        'Tutup Kaunter Disahkan',
        `Semakan Check & Found pada ${formatShortDate(today)} telah direkodkan.`,
      );
    } catch (err) {
      showToast(
        'error',
        'Pengesahan Gagal',
        err instanceof Error ? err.message : 'Sila semak input selisih.',
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Baki Semasa Sistem (Sirap 5mg/ml)
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {currentBalanceMl.toLocaleString()} ml
          </p>
          <p className="mt-1 font-mono-tabular text-xs text-slate-500">
            Bersamaan {currentBalanceMg.toLocaleString()} mg Methadone HCl
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Jumlah Keluar Hari Ini (DOT + DBB)
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
            {todayOutMl.toFixed(2)} ml
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ditulis dengan dakwat hitam (Akta Racun 1952)
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Status Tutup Kaunter Hari Ini (Check &amp; Found)
          </p>
          <div className="mt-2">
            {todayReconciliation ? (
              <StatusBadge tone="success" label="Disahkan" />
            ) : (
              <StatusBadge tone="warning" label="Belum Disahkan" />
            )}
          </div>
          <p className="mt-2 font-mono-tabular text-xs text-slate-500">
            {todayReconciliation
              ? `Fizikal: ${todayReconciliation.physicalBalanceMl} ml (Selisih: ${todayReconciliation.varianceMl} ml)`
              : 'Wajib dilaksanakan sebelum tamat waktu kaunter.'}
          </p>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">
            Peraturan Pematuhan Lampiran 22:
          </span>{' '}
          <span className="font-semibold text-red-600">MASUK = Dakwat Merah</span>{' '}
          ·{' '}
          <span className="font-semibold text-slate-900">
            KELUAR = Dakwat Hitam
          </span>{' '}
          · Tiada baris kosong atau pemadaman entri dibenarkan.
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {permissions.canAddLedgerStockIn && (
            <button
              type="button"
              onClick={() => setStockInOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              <PackagePlus className="h-4 w-4" />
              <span>Rekod Stok Masuk (Merah)</span>
            </button>
          )}
          {permissions.canDoDailyReconciliation && (
            <button
              type="button"
              onClick={() => setCheckFoundOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
            >
              <CheckSquare className="h-4 w-4" />
              <span>Tutup Kaunter (Check &amp; Found)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Lampiran 22</span>
          </button>
        </div>
      </div>

      <div className="print-area rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="print-only mb-4 border-b border-slate-300 pb-3">
          <p className="text-xs font-bold uppercase">
            KEMENTERIAN KESIHATAN MALAYSIA · LAMPIRAN 22 (AKTA RACUN 1952)
          </p>
          <p className="text-sm font-bold">
            BUKU DAFTAR / LEJAR BAHAN PSIKOTROPIK (SIRAP METHADONE HCl 5mg/ml)
          </p>
          <p className="text-xs">
            {facility.facilityName} ({facility.facilityCode})
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-3 font-medium">Tarikh &amp; Masa</th>
                <th className="px-3 py-3 font-medium">Jenis</th>
                <th className="px-3 py-3 font-medium">
                  Butiran Pesakit / Rujukan Invois &amp; Kelompok
                </th>
                <th className="px-3 py-3 font-medium text-right">Masuk (ml)</th>
                <th className="px-3 py-3 font-medium text-right">Keluar (ml)</th>
                <th className="px-3 py-3 font-medium text-right">Baki (ml)</th>
                <th className="px-3 py-3 font-medium">Pegawai</th>
                <th className="no-print px-3 py-3 font-medium text-right">
                  Pindaan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedEntries.map((entry) => {
                const isMasuk = entry.entryType === 'MASUK';
                const rowColor = isMasuk ? 'text-red-600' : 'text-slate-900';

                return (
                  <tr key={entry.id} className={rowColor}>
                    <td className="px-3 py-3 font-mono-tabular whitespace-nowrap">
                      {formatShortDate(entry.entryDate)} {entry.entryTime}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-[11px] font-bold ${
                          isMasuk
                            ? 'border-red-300 bg-red-50 text-red-700'
                            : 'border-slate-300 bg-slate-100 text-slate-900'
                        }`}
                      >
                        {entry.entryType}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">
                        {isMasuk
                          ? `Ruj: ${entry.referenceNo} · Kelompok: ${entry.batchNo || '—'} · Luput: ${formatShortDate(entry.expiryDate)}`
                          : `${entry.patientName || '—'} (${entry.methadoneId || entry.referenceNo})`}
                      </p>
                      {entry.notes && (
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {entry.notes}
                        </p>
                      )}
                      {entry.amendmentNote && (
                        <p className="mt-1 rounded border border-amber-200 bg-[#FFFBEB] px-2 py-1 text-[11px] text-amber-950">
                          <strong>Catatan Pindaan</strong> ({formatTimestampMY(entry.amendmentNote.amendedAt)} oleh {entry.amendmentNote.amendedBy}):{' '}
                          {entry.amendmentNote.note}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-tabular font-semibold">
                      {isMasuk ? `+${entry.volumeMl.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-tabular font-semibold">
                      {!isMasuk ? `-${entry.volumeMl.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono-tabular font-bold">
                      {entry.balanceAfterMl.toFixed(2)}
                    </td>
                    <td className="px-3 py-3">{entry.recordedBy}</td>
                    <td className="no-print px-3 py-3 text-right">
                      {permissions.canAmendLedger && (
                        <button
                          type="button"
                          onClick={() => setAmendEntry(entry)}
                          className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileEdit className="h-3 w-3" />
                          <span>Catatan Pindaan</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <StockInModal
        open={stockInOpen}
        onClose={() => setStockInOpen(false)}
        onSubmit={handleStockIn}
      />

      <LedgerAmendmentModal
        entry={amendEntry}
        onClose={() => setAmendEntry(null)}
        onSubmit={handleAmend}
      />

      <DailyCheckAndFoundModal
        open={checkFoundOpen}
        systemBalanceMl={currentBalanceMl}
        onClose={() => setCheckFoundOpen(false)}
        onSubmit={handleCheckAndFound}
      />
    </div>
  );
};
