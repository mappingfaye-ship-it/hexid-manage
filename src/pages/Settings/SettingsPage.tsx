import { useAuth } from '@/contexts/AuthContext';

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-6 max-w-xl">
      <h1 className="text-2xl font-display font-semibold">Paramètres / Profil</h1>
      <div className="card p-6 space-y-4">
        <div>
          <div className="text-xs text-hexid-muted">Identifiant</div>
          <div className="font-medium">{user?.username}</div>
        </div>
        <div>
          <div className="text-xs text-hexid-muted">Nom affiché</div>
          <div className="font-medium">{user?.displayName}</div>
        </div>
        <div>
          <div className="text-xs text-hexid-muted">Email</div>
          <div className="font-medium">{user?.email}</div>
        </div>
        <div>
          <div className="text-xs text-hexid-muted">Rôle</div>
          <div className="font-medium capitalize">{user?.role}</div>
        </div>
      </div>
    </div>
  );
}
