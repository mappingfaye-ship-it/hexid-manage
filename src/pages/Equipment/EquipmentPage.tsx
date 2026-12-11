import { useEffect, useState, FormEvent } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Equipment, EquipmentCategory } from '@/types';
import { EQUIPMENT_CATEGORY_LABELS } from '@/types';
import { Modal } from '@/components/shared/Modal';
import { Empty } from '@/components/shared/Empty';
import { Plus, Package, Search, Pencil, Trash2 } from 'lucide-react';

const empty = {
  name: '', reference: '', category: 'autres' as EquipmentCategory,
  quantity: 1, condition: 'good', ownership: 'hexid', description: '', notes: '',
};

export function EquipmentPage() {
  const { hasPermission, user } = useAuth();
  const [items, setItems] = useState<Equipment[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'equipment'), orderBy('name'));
    return onSnapshot(q, (s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment))), () => setItems([]));
  }, []);

  const filtered = items.filter((i) => {
    const m = !search || i.name.toLowerCase().includes(search.toLowerCase()) || i.reference?.toLowerCase().includes(search.toLowerCase());
    return m && (cat === 'all' || i.category === cat);
  });

  const openCreate = () => { setEditing(null); setForm(empty); setModal(true); };
  const openEdit = (item: Equipment) => {
    setEditing(item);
    setForm({
      name: item.name, reference: item.reference || '', category: item.category,
      quantity: item.quantity, condition: item.condition, ownership: item.ownership,
      description: item.description || '', notes: item.notes || '',
    });
    setModal(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        availableQuantity: editing ? Math.min(editing.availableQuantity, form.quantity) : form.quantity,
        updatedAt: new Date().toISOString(),
      };
      if (editing) {
        await updateDoc(doc(db, 'equipment', editing.id), payload);
      } else {
        await addDoc(collection(db, 'equipment'), { ...payload, createdAt: new Date().toISOString() });
      }
      setModal(false);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: Equipment) => {
    if (!hasPermission('equipment.delete')) return;
    if (!confirm(`Supprimer « ${item.name} » ?`)) return;
    await deleteDoc(doc(db, 'equipment', item.id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Matériel</h1>
          <p className="text-sm text-hexid-muted mt-1">{filtered.length} élément(s)</p>
        </div>
        {hasPermission('equipment.create') && (
          <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Ajouter</button>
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

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-hexid-bg flex items-center justify-center text-hexid-muted shrink-0">
                <Package size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm truncate">{item.name}</div>
                <div className="text-xs text-hexid-muted">{item.reference || EQUIPMENT_CATEGORY_LABELS[item.category]}</div>
                <div className="text-xs mt-1">Qté : {item.availableQuantity ?? item.quantity}/{item.quantity}</div>
              </div>
              <div className="flex flex-col gap-1">
                {hasPermission('equipment.edit') && (
                  <button className="btn-ghost px-1.5 py-1" onClick={() => openEdit(item)}><Pencil size={14} /></button>
                )}
                {hasPermission('equipment.delete') && (
                  <button className="btn-ghost px-1.5 py-1 text-hexid-danger" onClick={() => remove(item)}><Trash2 size={14} /></button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <div className="card"><Empty icon={Package} text="Aucun matériel. Ajoutez votre inventaire." /></div>}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Modifier le matériel' : 'Nouveau matériel'}>
        <form onSubmit={save} className="space-y-3">
          <input className="input" placeholder="Nom *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Référence" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })}>
            {Object.entries(EQUIPMENT_CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input className="input" type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: +e.target.value })} />
          <select className="input" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
            <option value="excellent">Excellent</option>
            <option value="good">Bon</option>
            <option value="fair">Correct</option>
            <option value="damaged">Endommagé</option>
            <option value="out_of_service">Hors service</option>
          </select>
          <textarea className="input min-h-[60px]" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? '...' : 'Enregistrer'}</button>
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Annuler</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
