import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Request } from '@/types';
import { formatDate } from '@/utils/format';
import { Plus, Inbox } from 'lucide-react';

export function RequestsPage() {
  const { hasPermission, user } = useAuth();
  const [items, setItems] = useState<Request[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ requesterName: '', description: '', email: '', phone: '', location: '' });

  useEffect(() => {
    const q = query(collection(db, 'requests'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() } as Request))), () => setItems([]));
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await addDoc(collection(db, 'requests'), {
      ...form,
      status: 'new',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setShowForm(false);
    setForm({ requesterName: '', description: '', email: '', phone: '', location: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Demandes</h1>
          <p className="text-sm text-hexid-muted mt-1">{items.length} demande(s)</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Ajouter</button>
      </div>
      {showForm && (
        <div className="card p-6 max-w-lg">
          <form onSubmit={create} className="space-y-3">
            <input className="input" placeholder="Nom du demandeur *" required value={form.requesterName} onChange={(e) => setForm({ ...form, requesterName: e.target.value })} />
            <textarea className="input min-h-[80px]" placeholder="Description *" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="input" placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="input" placeholder="Lieu" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">Enregistrer</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      <div className="space-y-3">
        {items.map((r) => (
          <div key={r.id} className="card p-4 flex items-start gap-3">
            <Inbox size={18} className="text-hexid-muted mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-medium text-sm">{r.requesterName}</div>
              <div className="text-xs text-hexid-muted line-clamp-2">{r.description}</div>
              <div className="text-xs text-hexid-muted mt-1">{formatDate(r.createdAt)} · {r.status}</div>
            </div>
          </div>
        ))}
        {items.length === 0 && <div className="card py-12 text-center text-hexid-muted">Aucune demande</div>}
      </div>
    </div>
  );
}
