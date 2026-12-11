import { useEffect, useState, FormEvent } from 'react';
import {
  collection,
  query,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  getDocs,
  where,
  limit,
} from 'firebase/firestore';
import { createUserWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { db, secondaryAuth } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import type { AppUser, UserRole, UserPermissions } from '@/types';
import { DEFAULT_PERMISSIONS } from '@/types';
import { cn } from '@/utils/cn';
import {
  UserPlus,
  Users,
  Shield,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Ban,
  RotateCcw,
} from 'lucide-react';

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Administrateur' },
  { value: 'manager', label: 'Responsable' },
  { value: 'technician', label: 'Technicien' },
  { value: 'collaborator', label: 'Collaborateur' },
];

export function AdministrationPage() {
  const { user, hasPermission } = useAuth();
  const [members, setMembers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    displayName: '',
    firstName: '',
    lastName: '',
    role: 'collaborator' as UserRole,
  });

  useEffect(() => {
    if (!hasPermission('users.manage') && !hasPermission('settings.manage')) return;
    const q = query(collection(db, 'users'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMembers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser)));
        setLoading(false);
      },
      () => {
        setMembers([]);
        setLoading(false);
      }
    );
    return unsub;
  }, [hasPermission]);

  if (!hasPermission('users.manage') && !hasPermission('settings.manage')) {
    return (
      <div className="card p-8 text-center text-hexid-muted">
        Accès administrateur requis
      </div>
    );
  }

  const resetForm = () => {
    setForm({
      username: '',
      email: '',
      password: '',
      displayName: '',
      firstName: '',
      lastName: '',
      role: 'collaborator',
    });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    const username = form.username.trim().toLowerCase();
    const email = form.email.trim().toLowerCase();
    const password = form.password;
    const displayName =
      form.displayName.trim() ||
      `${form.firstName} ${form.lastName}`.trim() ||
      username;

    try {
      if (!username || !email || !password) {
        throw new Error('Identifiant, email et mot de passe sont obligatoires');
      }
      if (password.length < 6) {
        throw new Error('Le mot de passe doit contenir au moins 6 caractères');
      }

      // Vérifier unicité du username
      const existing = await getDocs(
        query(collection(db, 'usernames'), where('username', '==', username), limit(1))
      );
      if (!existing.empty) {
        throw new Error(`L'identifiant « ${username} » est déjà utilisé`);
      }

      // Création Auth via instance secondaire → l'admin reste connecté
      const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const newUid = cred.user.uid;

      try {
        await updateProfile(cred.user, { displayName });
      } catch {
        // non bloquant
      }

      // Déconnecter l'utilisateur nouvellement créé de l'instance secondaire
      await signOut(secondaryAuth);

      const permissions: UserPermissions =
        DEFAULT_PERMISSIONS[form.role] || DEFAULT_PERMISSIONS.collaborator;

      const profile: AppUser = {
        uid: newUid,
        username,
        email,
        displayName,
        firstName: form.firstName.trim() || undefined,
        lastName: form.lastName.trim() || undefined,
        role: form.role,
        permissions,
        active: true,
        createdAt: new Date().toISOString(),
        createdBy: user?.uid,
      };

      await setDoc(doc(db, 'users', newUid), profile);
      await setDoc(doc(db, 'usernames', username), {
        username,
        email,
        uid: newUid,
      });

      setMessage({
        type: 'ok',
        text: `Compte « ${username} » créé avec succès. La personne peut se connecter avec cet identifiant.`,
      });
      resetForm();
      setShowForm(false);
    } catch (err: any) {
      console.error(err);
      let text = err.message || 'Erreur lors de la création';
      if (err.code === 'auth/email-already-in-use') {
        text = 'Cet email est déjà utilisé dans Authentication.';
      } else if (err.code === 'auth/weak-password') {
        text = 'Mot de passe trop faible (minimum 6 caractères).';
      } else if (err.code === 'auth/invalid-email') {
        text = 'Adresse email invalide.';
      }
      setMessage({ type: 'error', text });
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member: AppUser) => {
    if (member.uid === user?.uid) {
      setMessage({ type: 'error', text: 'Vous ne pouvez pas suspendre votre propre compte.' });
      return;
    }
    try {
      await updateDoc(doc(db, 'users', member.uid), {
        active: !member.active,
      });
      setMessage({
        type: 'ok',
        text: member.active
          ? `Compte ${member.username} suspendu.`
          : `Compte ${member.username} réactivé.`,
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur' });
    }
  };

  const changeRole = async (member: AppUser, role: UserRole) => {
    if (member.uid === user?.uid && role !== 'admin') {
      setMessage({ type: 'error', text: 'Vous ne pouvez pas retirer votre propre rôle admin.' });
      return;
    }
    try {
      const permissions = DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.collaborator;
      await updateDoc(doc(db, 'users', member.uid), { role, permissions });
      setMessage({ type: 'ok', text: `Rôle de ${member.username} mis à jour.` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-semibold">Administration</h1>
          <p className="text-sm text-hexid-muted mt-1">
            Gestion des comptes — compatible plan gratuit Spark (sans Cloud Functions)
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <UserPlus size={16} /> Créer un compte
        </button>
      </div>

      {message && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-md border px-4 py-3 text-sm',
            message.type === 'ok'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          )}
        >
          {message.type === 'ok' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
          <span>{message.text}</span>
        </div>
      )}

      {showForm && (
        <div className="card p-6 max-w-xl">
          <h2 className="font-medium mb-4 flex items-center gap-2">
            <UserPlus size={18} /> Nouveau membre
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label mb-1 block">Identifiant *</label>
                <input
                  className="input"
                  placeholder="prenom.nom"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                  disabled={saving}
                  autoComplete="off"
                />
                <p className="text-[11px] text-hexid-muted mt-1">Utilisé pour se connecter</p>
              </div>
              <div>
                <label className="label mb-1 block">Email *</label>
                <input
                  className="input"
                  type="email"
                  placeholder="prenom@hexid.fr"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>
            </div>

            <div>
              <label className="label mb-1 block">Mot de passe temporaire *</label>
              <input
                className="input"
                type="password"
                placeholder="Minimum 6 caractères"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={6}
                disabled={saving}
                autoComplete="new-password"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label mb-1 block">Prénom</label>
                <input
                  className="input"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  disabled={saving}
                />
              </div>
              <div>
                <label className="label mb-1 block">Nom</label>
                <input
                  className="input"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  disabled={saving}
                />
              </div>
            </div>

            <div>
              <label className="label mb-1 block">Nom affiché</label>
              <input
                className="input"
                placeholder="Laissé vide = Prénom Nom"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                disabled={saving}
              />
            </div>

            <div>
              <label className="label mb-1 block">Rôle</label>
              <select
                className="input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                disabled={saving}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-hexid-muted mt-1">
                Les permissions par défaut du rôle sont appliquées. Vous pourrez les affiner plus tard.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Création...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} /> Créer le compte
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                  setMessage(null);
                }}
                disabled={saving}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-4 py-3 border-b border-hexid-border flex items-center gap-2">
          <Users size={16} className="text-hexid-muted" />
          <span className="font-medium text-sm">Membres ({members.length})</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-hexid-muted">
            <Loader2 className="animate-spin mx-auto mb-2" size={24} />
            Chargement...
          </div>
        ) : members.length === 0 ? (
          <div className="py-12 text-center text-hexid-muted text-sm">
            Aucun membre. Créez le premier compte ci-dessus (ou bootstrap manuel).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hexid-border bg-hexid-bg/50 text-left text-hexid-muted">
                  <th className="px-4 py-3 font-medium">Membre</th>
                  <th className="px-4 py-3 font-medium">Identifiant</th>
                  <th className="px-4 py-3 font-medium">Rôle</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.uid} className="border-b border-hexid-border last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-medium">{m.displayName || '—'}</div>
                      <div className="text-xs text-hexid-muted">{m.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{m.username}</td>
                    <td className="px-4 py-3">
                      <select
                        className="input h-8 text-xs py-0 max-w-[140px]"
                        value={m.role}
                        onChange={(e) => changeRole(m, e.target.value as UserRole)}
                        disabled={m.uid === user?.uid}
                      >
                        {ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex px-2 py-0.5 rounded text-xs border',
                          m.active
                            ? 'bg-green-50 border-green-200 text-green-800'
                            : 'bg-red-50 border-red-200 text-red-800'
                        )}
                      >
                        {m.active ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        className="btn-ghost text-xs px-2 py-1"
                        onClick={() => toggleActive(m)}
                        disabled={m.uid === user?.uid}
                        title={m.active ? 'Suspendre' : 'Réactiver'}
                      >
                        {m.active ? (
                          <>
                            <Ban size={14} /> Suspendre
                          </>
                        ) : (
                          <>
                            <RotateCcw size={14} /> Réactiver
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card p-5 flex items-start gap-3">
        <Shield size={18} className="text-hexid-muted shrink-0 mt-0.5" />
        <div className="text-sm text-hexid-muted">
          <p className="font-medium text-hexid-text mb-1">Mode Spark (plan gratuit)</p>
          <p>
            La création de comptes se fait entièrement côté client via une instance Firebase
            secondaire. Aucune Cloud Function n’est requise. Les permissions par rôle sont
            appliquées automatiquement et restent modifiables.
          </p>
        </div>
      </div>
    </div>
  );
}
