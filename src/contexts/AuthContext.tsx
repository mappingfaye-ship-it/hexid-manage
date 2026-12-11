import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User as FirebaseUser,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '@/services/firebase/config';
import type { AppUser, UserPermissions, UserRole } from '@/types';
import { DEFAULT_PERMISSIONS } from '@/types';

interface AuthContextValue {
  user: AppUser | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = useCallback(async (fbUser: FirebaseUser) => {
    const userRef = doc(db, 'users', fbUser.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as AppUser;
      setUser({ ...data, uid: fbUser.uid });
    } else {
      // Bootstrap minimal profile
      const minimal: AppUser = {
        uid: fbUser.uid,
        username: fbUser.email?.split('@')[0] || 'user',
        email: fbUser.email || '',
        displayName: fbUser.displayName || fbUser.email || 'Utilisateur',
        role: 'collaborator',
        permissions: DEFAULT_PERMISSIONS.collaborator,
        active: true,
        createdAt: new Date().toISOString(),
      };
      await setDoc(userRef, minimal);
      setUser(minimal);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          await fetchUserProfile(fbUser);
        } catch (e) {
          console.error('Failed to load user profile', e);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [fetchUserProfile]);

  const login = async (username: string, password: string) => {
    const clean = username.trim().toLowerCase();
    if (!clean || !password) throw new Error('Identifiant et mot de passe requis');

    // Lookup username -> email (collection usernames)
    // Note: for production, prefer a Cloud Function to avoid enumeration.
    const q = query(
      collection(db, 'usernames'),
      where('username', '==', clean),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      // Fallback: treat as email if it looks like one
      if (clean.includes('@')) {
        await signInWithEmailAndPassword(auth, clean, password);
        return;
      }
      throw new Error('Identifiant ou mot de passe incorrect');
    }
    const data = snap.docs[0].data();
    const email = data.email as string;
    if (!email) throw new Error('Identifiant ou mot de passe incorrect');

    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    await firebaseSignOut(auth);
    setUser(null);
  };

  const hasPermission = (permission: string) => {
    if (!user || !user.active) return false;
    if (user.role === 'admin') return true;
    return !!user.permissions?.[permission];
  };

  const refreshUser = async () => {
    if (firebaseUser) await fetchUserProfile(firebaseUser);
  };

  return (
    <AuthContext.Provider
      value={{ user, firebaseUser, loading, login, logout, hasPermission, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
