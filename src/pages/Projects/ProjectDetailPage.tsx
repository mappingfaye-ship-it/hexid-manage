import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import type { Project, ProjectStatus, Equipment, ProjectEquipmentItem } from '@/types';
import { PROJECT_STATUS_LABELS } from '@/types';
import { formatDate, formatCurrency } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';

export function ProjectDetailPage() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState<Equipment[]>([]);
  const [addEqId, setAddEqId] = useState('');
  const [addQty, setAddQty] = useState(1);

  const load = async () => {
    if (!id) return;
    const snap = await getDoc(doc(db, 'projects', id));
    if (snap.exists()) setProject({ id: snap.id, ...snap.data() } as Project);
    setLoading(false);
  };

  useEffect(() => {
    load();
    getDocs(query(collection(db, 'equipment'), orderBy('name'))).then((s) => {
      setInventory(s.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
    });
  }, [id]);

  const setStatus = async (status: ProjectStatus) => {
    if (!project || !hasPermission('projects.edit')) return;
    await updateDoc(doc(db, 'projects', project.id), { status, updatedAt: new Date().toISOString() });
    setProject({ ...project, status });
  };

  const addEquipment = async () => {
    if (!project || !addEqId || !hasPermission('projects.edit')) return;
    const eq = inventory.find((e) => e.id === addEqId);
    if (!eq) return;
    const item: ProjectEquipmentItem = {
      equipmentId: eq.id,
      name: eq.name,
      quantity: addQty,
      owner: eq.ownership === 'hexid' ? 'HEXID' : eq.ownerName,
    };
    const equipmentItems = [...(project.equipmentItems || []), item];
    await updateDoc(doc(db, 'projects', project.id), { equipmentItems, updatedAt: new Date().toISOString() });
    setProject({ ...project, equipmentItems });
    setAddEqId('');
    setAddQty(1);
  };

  const removeEquipment = async (idx: number) => {
    if (!project || !hasPermission('projects.edit')) return;
    const equipmentItems = (project.equipmentItems || []).filter((_, i) => i !== idx);
    await updateDoc(doc(db, 'projects', project.id), { equipmentItems, updatedAt: new Date().toISOString() });
    setProject({ ...project, equipmentItems });
  };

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
        </div>
        {hasPermission('projects.edit') && (
          <select
            className="input w-full md:w-56"
            value={project.status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          >
            {Object.entries(PROJECT_STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5 space-y-3 text-sm">
          <h2 className="font-medium">Informations</h2>
          <Row label="Type" value={project.type} />
          <Row label="Client" value={project.clientName || project.clientCompany} />
          <Row label="Lieu" value={project.locationName || project.locationAddress} />
          <Row label="Date" value={formatDate(project.dateStart)} />
          <Row label="Horaires" value={project.timeStart && project.timeEnd ? `${project.timeStart} – ${project.timeEnd}` : undefined} />
        </div>
        {hasPermission('finance.view') && (
          <div className="card p-5 space-y-3 text-sm">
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

        <div className="card p-5 md:col-span-2 space-y-4">
          <h2 className="font-medium">Matériel associé</h2>
          {(project.equipmentItems || []).length === 0 ? (
            <p className="text-sm text-hexid-muted">Aucun matériel. Ajoutez des éléments pour les sorties / retours.</p>
          ) : (
            <ul className="space-y-2">
              {(project.equipmentItems || []).map((e, i) => (
                <li key={i} className="flex items-center justify-between text-sm border border-hexid-border rounded-md px-3 py-2">
                  <span>{e.quantity}× {e.name}</span>
                  {hasPermission('projects.edit') && (
                    <button type="button" className="btn-ghost px-2 py-1 text-hexid-danger" onClick={() => removeEquipment(i)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {hasPermission('projects.edit') && (
            <div className="flex flex-col sm:flex-row gap-2">
              <select className="input flex-1" value={addEqId} onChange={(e) => setAddEqId(e.target.value)}>
                <option value="">— Choisir dans l’inventaire —</option>
                {inventory.map((eq) => (
                  <option key={eq.id} value={eq.id}>{eq.name} {eq.reference ? `(${eq.reference})` : ''}</option>
                ))}
              </select>
              <input className="input w-24" type="number" min={1} value={addQty} onChange={(e) => setAddQty(+e.target.value)} />
              <button type="button" className="btn-primary" onClick={addEquipment} disabled={!addEqId}>
                <Plus size={16} /> Ajouter
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-hexid-muted">{label}</span>
      <span className="text-right">{value || '—'}</span>
    </div>
  );
}
