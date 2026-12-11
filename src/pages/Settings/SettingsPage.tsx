import { useState, FormEvent, ChangeEvent } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/services/firebase/config';
import { useAuth } from '@/contexts/AuthContext';
import { fileToDataUrl } from '@/utils/image';
import { Camera, Loader2 } from 'lucide-react';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [functionTitle, setFunctionTitle] = useState(user?.function || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  if (!user) return null;

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMsg('');
    try {
      const dataUrl = await fileToDataUrl(file);
      setPhotoURL(dataUrl);
    } catch (err: any) {
      setMsg(err.message || 'Erreur image');
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim() || user.username,
        phone: phone.trim(),
        function: functionTitle.trim(),
        photoURL: photoURL || null,
      });
      await refreshUser();
      setMsg('Profil enregistré.');
    } catch (err: any) {
      setMsg(err.message || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <h1 className="text-2xl font-display font-semibold">Profil</h1>

      <form onSubmit={save} className="card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            {photoURL ? (
              <img src={photoURL} alt="" className="w-20 h-20 rounded-full object-cover border border-hexid-border" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-hexid-sidebar text-white flex items-center justify-center text-xl font-medium">
                {(user.displayName || user.username || '?').slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-hexid-border flex items-center justify-center cursor-pointer shadow-sm hover:bg-hexid-bg">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
              <input type="file" accept="image/*" className="hidden" onChange={onPhoto} />
            </label>
          </div>
          <div className="text-sm text-hexid-muted">
            Photo de profil (stockée dans Firestore, sans Storage).
            <br />Max ~400px, JPEG compressé.
          </div>
        </div>

        <div>
          <label className="label mb-1 block">Identifiant</label>
          <input className="input bg-hexid-bg" value={user.username} disabled />
        </div>
        <div>
          <label className="label mb-1 block">Nom affiché</label>
          <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        <div>
          <label className="label mb-1 block">Email</label>
          <input className="input bg-hexid-bg" value={user.email} disabled />
        </div>
        <div>
          <label className="label mb-1 block">Téléphone</label>
          <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="label mb-1 block">Fonction</label>
          <input className="input" value={functionTitle} onChange={(e) => setFunctionTitle(e.target.value)} placeholder="Technicien mapping, Régie..." />
        </div>
        <div>
          <label className="label mb-1 block">Rôle</label>
          <input className="input bg-hexid-bg capitalize" value={user.role} disabled />
        </div>

        {msg && <p className="text-sm text-hexid-muted">{msg}</p>}
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Enregistrement...' : 'Enregistrer le profil'}
        </button>
      </form>
    </div>
  );
}
