import { useAuth } from '@/contexts/AuthContext';
import { Wallet } from 'lucide-react';

export function FinancePage() {
  const { hasPermission } = useAuth();
  if (!hasPermission('finance.view')) {
    return <div className="card p-8 text-center text-hexid-muted">Accès non autorisé aux finances</div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Finances</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-xs text-hexid-muted">Encaissé</div>
          <div className="text-2xl font-semibold mt-1">—</div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-hexid-muted">À recevoir</div>
          <div className="text-2xl font-semibold mt-1">—</div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-hexid-muted">Dépenses</div>
          <div className="text-2xl font-semibold mt-1">—</div>
        </div>
      </div>
      <div className="card p-8 text-center text-hexid-muted">
        <Wallet size={32} className="mx-auto mb-3 opacity-40" />
        <p>Indicateurs calculés à partir des projets et transactions Firestore.</p>
      </div>
    </div>
  );
}
