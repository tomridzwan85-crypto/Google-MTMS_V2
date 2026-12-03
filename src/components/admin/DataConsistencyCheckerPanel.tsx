import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, RefreshCw, Search } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';

export const DataConsistencyCheckerPanel: React.FC = () => {
  const { db } = useAppContext();
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const runCheck = () => {
    setLoading(true);
    // Simulate inconsistency check
    const anomalies = [];

    // Check 1: Ledger entries exist without corresponding dispensing records
    // This is a dummy check for demonstration
    if (db.ledgerEntries.length > db.dispensingRecords.length) {
      anomalies.push({
        type: 'Ledger Discrepancy',
        message: 'More ledger entries than dispensing records found.',
        severity: 'warning'
      });
    }

    setResults(anomalies);
    setLoading(false);
  };

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Pemeriksa Konsistensi Data
          </h3>
          <p className="text-xs text-slate-500">
            Semak data lejar vs rekod pendispensan (DOT/DBB)
          </p>
        </div>
        <button
          onClick={runCheck}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115E59]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Memeriksa...' : 'Jalankan Pemeriksaan'}
        </button>
      </div>

      {results.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 p-4 rounded-lg">
          <CheckCircle className="h-5 w-5" />
          Data konsisten. Tiada anomali ditemui.
        </div>
      ) : (
        <div className="space-y-2">
          {results.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 p-4 rounded-lg">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{r.type}</p>
                <p className="text-xs">{r.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
