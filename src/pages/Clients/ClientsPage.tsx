import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Client } from '@/types';
import { Plus, Search, ContactRound } from 'lucide-react';

export function ClientsPage() {
  const { hasPermission, user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '' });

  useEffect(() => {
    const q = query(collection(db, 'clients'), orderBy('name'));
    return onSnapshot(q, (s) => setClients(s.docs.map((d) => ({ id: d.id, ...d.data() } as Client))), () => setClients([]));
  }, []);

  const filtered = clients.filter((c) =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.company?.toLowerCase().includes(search.toLowerCase())
  );

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('clients.create') || !user) return;
    await addDoc(collection(db, 'clients'), {
      ...form,
      contacts: [],
      projectIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setShowForm(false);
    setForm({ name: '', company: '', email: '', phone: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Clients</h1>
          <p className="text-sm text-hexid-muted mt-1">{filtered.length} client(s)</p>
        </div>
        {hasPermission('clients.create') && (
          <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Nouveau client</button>
        )}
      </div>
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hexid-muted" />
        <input className="input pl-9" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {showForm && (
        <div className="card p-6 max-w-lg">
          <form onSubmit={create} className="space-y-3">
            <input className="input" placeholder="Nom *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Entreprise" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <input className="input" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="input" placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">Enregistrer</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <div key={c.id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-hexid-bg flex items-center justify-center text-hexid-muted">
                <ContactRound size={18} />
              </div>
              <div>
                <div className="font-medium text-sm">{c.name}</div>
                <div className="text-xs text-hexid-muted">{c.company || c.email || '—'}</div>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="col-span-full py-12 text-center text-hexid-muted">Aucun client</div>}
      </div>
    </div>
  );
}
