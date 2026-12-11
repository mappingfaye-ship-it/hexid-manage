import { useEffect, useState } from 'react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import type { AppUser } from '@/types';
import { Users } from 'lucide-react';

export function TeamPage() {
  const [members, setMembers] = useState<AppUser[]>([]);
  useEffect(() => {
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (s) => setMembers(s.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser))), () => setMembers([]));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-display font-semibold">Équipe</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((m) => (
          <div key={m.uid} className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-hexid-sidebar text-white flex items-center justify-center text-xs font-medium">
              {(m.displayName || m.username || '?').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="font-medium text-sm">{m.displayName || m.username}</div>
              <div className="text-xs text-hexid-muted capitalize">{m.role} · {m.active ? 'Actif' : 'Suspendu'}</div>
            </div>
          </div>
        ))}
        {members.length === 0 && (
          <div className="col-span-full card py-12 text-center text-hexid-muted">
            <Users size={32} className="mx-auto mb-3 opacity-40" />
            Aucun membre (créez des comptes via l'administration)
          </div>
        )}
      </div>
    </div>
  );
}
