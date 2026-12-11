import { useEffect, useState } from 'react';
import {
  collection, query, where, orderBy, onSnapshot, addDoc, doc, getDoc, updateDoc,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Project, ProjectEquipmentItem } from '@/types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ClipboardCheck, FileDown, Check } from 'lucide-react';

type Line = ProjectEquipmentItem & {
  unloaded: boolean;
  reloaded: boolean;
  missing: boolean;
  damaged: boolean;
  lineNotes: string;
};

export function MovementsPage() {
  const { user, hasPermission } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [project, setProject] = useState<Project | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [observations, setObservations] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!hasPermission('equipment.checkout')) return;
    const q = query(
      collection(db, 'projects'),
      where('status', 'in', ['confirme', 'en_preparation', 'en_cours', 'termine']),
      orderBy('updatedAt', 'desc')
    );
    return onSnapshot(
      q,
      (s) => setProjects(s.docs.map((d) => ({ id: d.id, ...d.data() } as Project))),
      () => {
        // fallback without composite index
        onSnapshot(collection(db, 'projects'), (snap) => {
          const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project));
          setProjects(
            all.filter((p) =>
              ['confirme', 'en_preparation', 'en_cours', 'termine', 'devis_envoye'].includes(p.status)
            )
          );
        });
      }
    );
  }, [hasPermission]);

  useEffect(() => {
    if (!projectId) {
      setProject(null);
      setLines([]);
      return;
    }
    getDoc(doc(db, 'projects', projectId)).then((snap) => {
      if (!snap.exists()) return;
      const p = { id: snap.id, ...snap.data() } as Project;
      setProject(p);
      const items = p.equipmentItems || [];
      setLines(
        items.map((it) => ({
          ...it,
          unloaded: false,
          reloaded: false,
          missing: false,
          damaged: false,
          lineNotes: '',
        }))
      );
    });
  }, [projectId]);

  if (!hasPermission('equipment.checkout')) {
    return <div className="card p-8 text-center text-hexid-muted">Accès non autorisé</div>;
  }

  const toggle = (idx: number, field: keyof Line) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, [field]: !l[field] } : l))
    );
  };

  const generatePdf = () => {
    if (!project || !user) return;
    const docPdf = new jsPDF();
    docPdf.setFontSize(16);
    docPdf.text('HEXID MAPPING — Fiche matériel', 14, 18);
    docPdf.setFontSize(10);
    docPdf.text('Donnons vie à vos façades.', 14, 24);
    docPdf.text(`Projet : ${project.name}`, 14, 34);
    docPdf.text(`Réf. : ${project.reference || '—'}`, 14, 40);
    docPdf.text(`Lieu : ${project.locationName || project.locationAddress || '—'}`, 14, 46);
    docPdf.text(`Date : ${project.dateStart || new Date().toLocaleDateString('fr-FR')}`, 14, 52);
    docPdf.text(`Responsable : ${user.displayName || user.username}`, 14, 58);
    docPdf.text(`Observations : ${observations || '—'}`, 14, 64);

    autoTable(docPdf, {
      startY: 72,
      head: [['Matériel', 'Qté', 'Proprio.', 'Déchargé', 'Rechargé', 'Manquant', 'Endommagé']],
      body: lines.map((l) => [
        l.name,
        String(l.quantity),
        l.owner || 'HEXID',
        l.unloaded ? 'Oui' : '',
        l.reloaded ? 'Oui' : '',
        l.missing ? 'Oui' : '',
        l.damaged ? 'Oui' : '',
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [26, 26, 26] },
    });

    const y = (docPdf as any).lastAutoTable?.finalY + 16 || 200;
    docPdf.text('Signature responsable : ________________', 14, y);
    docPdf.text('Signature réception : ________________', 110, y);
    docPdf.save(`HEXID-${project.reference || project.id}-materiel.pdf`);
  };

  const saveMovement = async (type: 'checkout' | 'return') => {
    if (!project || !user) return;
    setSaving(true);
    setMsg('');
    try {
      await addDoc(collection(db, 'equipment_movements'), {
        projectId: project.id,
        projectName: project.name,
        projectReference: project.reference || '',
        type,
        items: lines.map((l) => ({
          equipmentId: l.equipmentId,
          name: l.name,
          quantity: l.quantity,
          unloaded: l.unloaded,
          reloaded: l.reloaded,
          missing: l.missing,
          damaged: l.damaged,
          notes: l.lineNotes,
        })),
        responsibleId: user.uid,
        responsibleName: user.displayName || user.username,
        date: new Date().toISOString(),
        observations,
        validated: true,
        createdAt: new Date().toISOString(),
      });
      setMsg(type === 'checkout' ? 'Sortie enregistrée.' : 'Retour enregistré.');
    } catch (e: any) {
      setMsg(e.message || 'Erreur enregistrement');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold">Sorties et retours</h1>
        <p className="text-sm text-hexid-muted mt-1">
          Cochez DÉCHARGÉ à l’arrivée et RECHARGÉ au retour. Générez la fiche PDF A4.
        </p>
      </div>

      <div className="card p-5 space-y-4">
        <div>
          <label className="label mb-1 block">Projet</label>
          <select className="input max-w-xl" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">— Sélectionner un projet —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.reference ? `${p.reference} — ` : ''}{p.name}
              </option>
            ))}
          </select>
          {projects.length === 0 && (
            <p className="text-xs text-hexid-muted mt-1">Aucun projet éligible. Créez un projet et associez du matériel.</p>
          )}
        </div>

        {!projectId && (
          <div className="py-10 text-center text-hexid-muted">
            <ClipboardCheck size={32} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">Sélectionnez un projet pour gérer le matériel DÉCHARGÉ / RECHARGÉ.</p>
          </div>
        )}

        {project && (
          <>
            <div className="text-sm text-hexid-muted">
              Lieu : {project.locationName || project.locationAddress || '—'} · Date : {project.dateStart || '—'}
            </div>

            {lines.length === 0 ? (
              <p className="text-sm text-hexid-muted py-6">
                Aucun matériel associé à ce projet. Ouvrez le projet et ajoutez du matériel depuis l’inventaire.
              </p>
            ) : (
              <div className="overflow-x-auto border border-hexid-border rounded-md">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-hexid-bg/50 text-left text-hexid-muted border-b border-hexid-border">
                      <th className="px-3 py-2">Matériel</th>
                      <th className="px-3 py-2">Qté</th>
                      <th className="px-3 py-2 text-center">Déchargé</th>
                      <th className="px-3 py-2 text-center">Rechargé</th>
                      <th className="px-3 py-2 text-center">Manquant</th>
                      <th className="px-3 py-2 text-center">Endommagé</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l, idx) => (
                      <tr key={idx} className="border-b border-hexid-border last:border-0">
                        <td className="px-3 py-2 font-medium">{l.name}</td>
                        <td className="px-3 py-2">{l.quantity}</td>
                        {(['unloaded', 'reloaded', 'missing', 'damaged'] as const).map((f) => (
                          <td key={f} className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => toggle(idx, f)}
                              className={`w-8 h-8 rounded border inline-flex items-center justify-center ${
                                l[f] ? 'bg-hexid-sidebar text-white border-hexid-sidebar' : 'border-hexid-border'
                              }`}
                            >
                              {l[f] && <Check size={14} />}
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div>
              <label className="label mb-1 block">Observations</label>
              <textarea className="input min-h-[70px]" value={observations} onChange={(e) => setObservations(e.target.value)} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={saving || !lines.length} onClick={() => saveMovement('checkout')}>
                Valider sortie
              </button>
              <button className="btn-secondary" disabled={saving || !lines.length} onClick={() => saveMovement('return')}>
                Valider retour
              </button>
              <button className="btn-secondary" disabled={!lines.length} onClick={generatePdf}>
                <FileDown size={16} /> PDF A4
              </button>
            </div>
            {msg && <p className="text-sm text-hexid-muted">{msg}</p>}
          </>
        )}
      </div>
    </div>
  );
}
