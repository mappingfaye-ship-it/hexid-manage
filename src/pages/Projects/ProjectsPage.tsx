import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Project, ProjectStatus } from '@/types';
import { PROJECT_STATUS_LABELS } from '@/types';
import { formatDate, generateReference } from '@/utils/format';
import { Link } from 'react-router-dom';
import { Plus, Search, FolderKanban } from 'lucide-react';

export function ProjectsPage() {
  const { user, hasPermission } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', type: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'projects'), orderBy('updatedAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Project)));
    }, () => setProjects([]));
    return unsub;
  }, []);

  const filtered = projects.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.reference?.toLowerCase().includes(search.toLowerCase()) ||
      p.clientName?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('projects.create') || !user) return;
    setSaving(true);
    try {
      const ref = generateReference();
      await addDoc(collection(db, 'projects'), {
        reference: ref,
        name: form.name,
        description: form.description,
        type: form.type,
        status: 'demande_recue' as ProjectStatus,
        teamIds: [],
        equipmentItems: [],
        documentIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: user.uid,
      });
      setShowForm(false);
      setForm({ name: '', description: '', type: '' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Projets</h1>
          <p className="text-sm text-hexid-muted mt-1">{filtered.length} projet(s)</p>
        </div>
        {hasPermission('projects.create') && (
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={16} /> Nouveau projet
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hexid-muted" />
          <input
            className="input pl-9"
            placeholder="Rechercher..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input w-full sm:w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">Tous les statuts</option>
          {Object.entries(PROJECT_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {showForm && (
        <div className="card p-6">
          <h2 className="font-medium mb-4">Nouveau projet</h2>
          <form onSubmit={createProject} className="space-y-4 max-w-lg">
            <div>
              <label className="label mb-1 block">Nom *</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label mb-1 block">Type de prestation</label>
              <input className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="Mapping façade, projection..." />
            </div>
            <div>
              <label className="label mb-1 block">Description</label>
              <textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Création...' : 'Créer'}</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Annuler</button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-hexid-muted">
            <FolderKanban size={32} className="mx-auto mb-3 opacity-40" />
            <p>Aucun projet trouvé</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hexid-border bg-hexid-bg/50 text-left text-hexid-muted">
                  <th className="px-4 py-3 font-medium">Référence</th>
                  <th className="px-4 py-3 font-medium">Nom</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-hexid-border last:border-0 hover:bg-hexid-bg/40">
                    <td className="px-4 py-3 font-mono text-xs">{p.reference}</td>
                    <td className="px-4 py-3">
                      <Link to={`/projects/${p.id}`} className="font-medium hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-hexid-muted">{p.clientName || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded text-xs bg-hexid-bg border border-hexid-border">
                        {PROJECT_STATUS_LABELS[p.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-hexid-muted">{formatDate(p.dateStart)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
