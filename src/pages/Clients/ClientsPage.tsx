import { useEffect, useState, FormEvent } from 'react';
import {
  collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc,
} from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Client } from '@/types';
import { Modal } from '@/components/shared/Modal';
import { Empty } from '@/components/shared/Empty';
import { Plus, Search, ContactRound, Pencil, Trash2 } from 'lucide-react';

const emptyForm = { name: '', company: '', email: '', phone: '', address: '', notes: '' };

export function ClientsPage() {
  const { hasPermission, user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'clients'), orderBy('name'));
    return onSnapshot(q, (s) => {
      setClients(s.docs.map((d) => ({ id: d.id, ...d.data() } as Client)));
    }, () => setClients([]));
  }, []);

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase();
    return !q || [c.name, c.company, c.email, c.phone].some((v) => v?.toLowerCase().includes(q));
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModal(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      name: c.name || '',
      company: c.company || '',
      email: c.email || '',
      phone: c.phone || '',
      address: c.address || '',
      notes: c.notes || '',
    });
    setError('');
    setModal(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        contacts: editing?.contacts || [],
        projectIds: editing?.projectIds || [],
        updatedAt: new Date().toISOString(),
      };
      if (editing) {
        if (!hasPermission('clients.edit')) throw new Error('Permission refusée');
        await updateDoc(doc(db, 'clients', editing.id), payload);
      } else {
        if (!hasPermission('clients.create')) throw new Error('Permission refusée');
        await addDoc(collection(db, 'clients'), {
          ...payload,
          createdAt: new Date().toISOString(),
        });
      }
      setModal(false);
    } catch (err: any) {
      setError(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Client) => {
    if (!hasPermission('clients.delete')) return;
    if (!confirm(`Supprimer le client « ${c.name} » ?`)) return;
    await deleteDoc(doc(db, 'clients', c.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Clients</h1>
          <p className="text-sm text-hexid-muted mt-1">{filtered.length} client(s)</p>
        </div>
        {hasPermission('clients.create') && (
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={16} /> Nouveau client
          </button>
        )}
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hexid-muted" />
        <input className="input pl-9" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <Empty icon={ContactRound} text="Aucun client. Créez-en un pour commencer." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hexid-border bg-hexid-bg/50 text-left text-hexid-muted">
                  <th className="px-4 py-3 font-medium">Nom</th>
                  <th className="px-4 py-3 font-medium">Entreprise</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium w-28">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-b border-hexid-border last:border-0 hover:bg-hexid-bg/30">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-hexid-muted">{c.company || '—'}</td>
                    <td className="px-4 py-3 text-hexid-muted">
                      <div>{c.email || '—'}</div>
                      <div className="text-xs">{c.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {hasPermission('clients.edit') && (
                          <button className="btn-ghost px-2 py-1" onClick={() => openEdit(c)} title="Modifier">
                            <Pencil size={14} />
                          </button>
                        )}
                        {hasPermission('clients.delete') && (
                          <button className="btn-ghost px-2 py-1 text-hexid-danger" onClick={() => remove(c)} title="Supprimer">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier le client' : 'Nouveau client'}>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="label mb-1 block">Nom *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label mb-1 block">Entreprise</label>
            <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label mb-1 block">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label mb-1 block">Téléphone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label mb-1 block">Adresse</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div>
            <label className="label mb-1 block">Notes</label>
            <textarea className="input min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          {error && <p className="text-sm text-hexid-danger">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</button>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Annuler</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
