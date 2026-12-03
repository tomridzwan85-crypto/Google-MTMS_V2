import React, { useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { MissedDoseGuardrailBanner } from '../../components/dispensing/MissedDoseGuardrailBanner';
import { StockInModal } from '../../components/ledger/StockInModal';
import { LedgerAmendmentModal } from '../../components/ledger/LedgerAmendmentModal';
import { useAppContext } from '../../context/AppContext';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { addLedgerEntry, amendLedgerEntry } from '../../services/ledgerService';

const PharmacistWorkspace: React.FC = () => {
  const [showStockIn, setShowStockIn] = useState(false);
  const [showAmendment, setShowAmendment] = useState(false);
  const { db, updateDb } = useAppContext();
  const { session } = useAuth();
  const { showToast } = useToast();

  const handleStockIn = (payload: any) => {
    updateDb((prev) => addLedgerEntry(prev, session, payload));
    setShowStockIn(false);
    showToast('success', 'Stok Ditambah', 'Rekod stok masuk telah disimpan.');
  };

  const handleAmendment = (payload: any) => {
    updateDb((prev) => amendLedgerEntry(prev, session, payload));
    setShowAmendment(false);
    showToast('success', 'Lejar Dipinda', 'Pindaan lejar telah direkodkan.');
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Pharmacist Console</h1>
        <MissedDoseGuardrailBanner />

        <div className="flex gap-4">
          <button onClick={() => setShowStockIn(true)} className="px-4 py-2 bg-blue-600 text-white rounded">
            Stock In
          </button>
          <button onClick={() => setShowAmendment(true)} className="px-4 py-2 bg-yellow-600 text-white rounded">
            Amendment
          </button>
        </div>

        <StockInModal open={showStockIn} onClose={() => setShowStockIn(false)} onSubmit={handleStockIn} />
        <LedgerAmendmentModal open={showAmendment} onClose={() => setShowAmendment(false)} onSubmit={handleAmendment} />
      </div>
    </AppShell>
  );
};

export default PharmacistWorkspace;
