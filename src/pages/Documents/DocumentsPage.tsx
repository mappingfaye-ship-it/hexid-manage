import { useAuth } from '@/contexts/AuthContext';
import { FileText } from 'lucide-react';

export function DocumentsPage() {
  const { hasPermission } = useAuth();
  if (!hasPermission('documents.view')) {
    return <div className="card p-8 text-center text-hexid-muted">Accès non autorisé</div>;
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Documents</h1>
      <div className="card p-8 text-center text-hexid-muted">
        <FileText size={32} className="mx-auto mb-3 opacity-40" />
        <p>Bibliothèque documentaire connectée à Firebase Storage.</p>
        <p className="text-xs mt-2">Upload, prévisualisation et association aux projets disponibles pour les utilisateurs autorisés.</p>
      </div>
    </div>
  );
}
