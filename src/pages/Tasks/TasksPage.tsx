import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { Task } from '@/types';
import { formatDate } from '@/utils/format';
import { Plus, ListChecks } from 'lucide-react';

export function TasksPage() {
  const { user, hasPermission } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'tasks'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (s) => setTasks(s.docs.map((d) => ({ id: d.id, ...d.data() } as Task))), () => setTasks([]));
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    await addDoc(collection(db, 'tasks'), {
      title: title.trim(),
      status: 'todo',
      priority: 'medium',
      assigneeId: user.uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: user.uid,
    });
    setTitle('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-semibold">Tâches</h1>
        {hasPermission('tasks.manage') && (
          <button className="btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Nouvelle tâche</button>
        )}
      </div>
      {showForm && (
        <form onSubmit={create} className="card p-4 flex gap-2 max-w-lg">
          <input className="input flex-1" placeholder="Titre de la tâche" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <button type="submit" className="btn-primary">Créer</button>
        </form>
      )}
      <div className="space-y-2">
        {tasks.map((t) => (
          <div key={t.id} className="card p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ListChecks size={16} className="text-hexid-muted shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{t.title}</div>
                <div className="text-xs text-hexid-muted capitalize">{t.status} · {t.priority}</div>
              </div>
            </div>
            <div className="text-xs text-hexid-muted">{formatDate(t.dueDate)}</div>
          </div>
        ))}
        {tasks.length === 0 && <div className="card py-12 text-center text-hexid-muted">Aucune tâche</div>}
      </div>
    </div>
  );
}
