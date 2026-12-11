import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Equipment, EquipmentCategory } from '@/types';
import { EQUIPMENT_CATEGORY_LABELS } from '@/types';
import { Plus, Package, Search } from 'lucide-react';

export function EquipmentPage() {
  const { hasPermission, user } = useAuth();
  const [items, setItems] = useState<Equipment[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', reference: '', category: 'autres' as EquipmentCategory, quantity: 1 });

  useEffect(() => {
    const q = query(collection(db, 'equipment'), orderBy('name'));
    return onSnapshot(q, (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment))), () => setItems([]));
  }, []);

  const filtered = items.filter((i) => {
    const m = !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.reference?.toLowerCase().includes(search.toLowerCase());
    const c = cat === 'all' || i.category === cat;
    return m && c;
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('equipment.create') || !user) return;
    await addDoc(collection(db, 'equipment'), {
      ...form,
      availableQuantity: form.quantity,
      condition: 'good',
      ownership: 'hexid',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setShowForm(false);
    setForm({ name: '', reference: '', category: 'autres', quantity: 1 });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Matériel</h1>
          <p className="text-sm text-hexid-muted mt-1">{filtered.length} élément(s)</p>
        </div>
        {hasPermission('equipment.create') && (
          <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Ajouter</button>
        )}
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-hexid-muted" />
          <input className="input pl-9" placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-full sm:w-48" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">Toutes catégories</option>
          {Object.entries(EQUIPMENT_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {showForm && (
        <div className="card p-6 max-w-lg">
          <h2 className="font-medium mb-4">Nouveau matériel</h2>
          <form onSubmit={create} className="space-y-3">
            <input className="input" placeholder="Nom *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Référence" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })}>
              {Object.entries(EQUIPMENT_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input className="input" type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: +e.target.value })} />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary">Enregistrer</button>
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Annuler</button>
            </div>
          </form>
        </div>
      )}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-hexid-bg flex items-center justify-center text-hexid-muted">
                <Package size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm truncate">{item.name}</div>
                <div className="text-xs text-hexid-muted">{item.reference || EQUIPMENT_CATEGORY_LABELS[item.category]}</div>
                <div className="text-xs mt-1">Qté : {item.availableQuantity}/{item.quantity} · {item.condition}</div>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full py-12 text-center text-hexid-muted">Aucun matériel</div>
        )}
      </div>
    </div>
  );
}
