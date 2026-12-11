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
        <p className="mb-2">Bibliothèque documentaire</p>
        <p className="text-xs">
          Sur le plan Spark, les fichiers peuvent être référencés par lien externe
          (Google Drive, Dropbox, etc.). L’activation de Firebase Storage est optionnelle
          et nécessite parfois le plan Blaze.
        </p>
      </div>
    </div>
  );
}
