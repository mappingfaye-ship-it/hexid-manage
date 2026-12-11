import { useAuth } from '@/contexts/AuthContext';
import { ClipboardCheck } from 'lucide-react';

export function MovementsPage() {
  const { hasPermission } = useAuth();
  if (!hasPermission('equipment.checkout')) {
    return <div className="card p-8 text-center text-hexid-muted">Accès non autorisé</div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Sorties et retours</h1>
      <p className="text-sm text-hexid-muted">Sélectionnez un projet pour gérer le matériel DÉCHARGÉ / RECHARGÉ et générer la fiche PDF A4.</p>
      <div className="card p-8 text-center">
        <ClipboardCheck size={32} className="mx-auto mb-3 text-hexid-muted opacity-50" />
        <p className="text-sm text-hexid-muted">Module prêt — sélectionnez un projet confirmé ou en préparation pour démarrer une sortie.</p>
      </div>
    </div>
  );
}
