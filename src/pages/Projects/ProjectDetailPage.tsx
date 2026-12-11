import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import type { Project } from '@/types';
import { PROJECT_STATUS_LABELS } from '@/types';
import { formatDate, formatCurrency } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft } from 'lucide-react';

export function ProjectDetailPage() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, 'projects', id)).then((snap) => {
      if (snap.exists()) setProject({ id: snap.id, ...snap.data() } as Project);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="text-hexid-muted">Chargement...</div>;
  if (!project) return <div>Projet introuvable</div>;

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-hexid-muted hover:text-hexid-text">
        <ArrowLeft size={16} /> Retour aux projets
      </Link>
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-hexid-muted mb-1">{project.reference}</div>
          <h1 className="text-2xl font-display font-semibold">{project.name}</h1>
          <span className="inline-flex mt-2 px-2 py-0.5 rounded text-xs bg-hexid-bg border">
            {PROJECT_STATUS_LABELS[project.status]}
          </span>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5 space-y-3">
          <h2 className="font-medium">Informations</h2>
          <Row label="Type" value={project.type} />
          <Row label="Client" value={project.clientName || project.clientCompany} />
          <Row label="Lieu" value={project.locationName || project.locationAddress} />
          <Row label="Date" value={formatDate(project.dateStart)} />
          <Row label="Horaires" value={project.timeStart && project.timeEnd ? `${project.timeStart} – ${project.timeEnd}` : undefined} />
        </div>
        {hasPermission('finance.view') && (
          <div className="card p-5 space-y-3">
            <h2 className="font-medium">Finances</h2>
            <Row label="Total" value={formatCurrency(project.totalPrice)} />
            <Row label="Acompte" value={formatCurrency(project.deposit)} />
            <Row label="Solde" value={formatCurrency(project.balance)} />
          </div>
        )}
        <div className="card p-5 md:col-span-2">
          <h2 className="font-medium mb-2">Description</h2>
          <p className="text-sm text-hexid-muted whitespace-pre-wrap">{project.description || '—'}</p>
        </div>
        <div className="card p-5 md:col-span-2">
          <h2 className="font-medium mb-3">Matériel associé</h2>
          {project.equipmentItems?.length ? (
            <ul className="text-sm space-y-1">
              {project.equipmentItems.map((e, i) => (
                <li key={i}>{e.quantity}× {e.name}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-hexid-muted">Aucun matériel associé</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-hexid-muted">{label}</span>
      <span>{value || '—'}</span>
    </div>
  );
}
