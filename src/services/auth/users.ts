import {
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  orderBy,
  deleteDoc,
  getDoc,
} from 'firebase/firestore';
import { auth, secondaryAuth, db } from '@/services/firebase/config';
import type { AppUser, UserRole, UserPermissions } from '@/types';
import { DEFAULT_PERMISSIONS } from '@/types';

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  permissions?: UserPermissions;
  phone?: string;
  function?: string;
}

/**
 * Create a new team member — 100% Spark compatible.
 * Uses a secondary Auth instance so the current admin stays signed in.
 */
export async function createTeamUser(
  input: CreateUserInput,
  createdByUid: string
): Promise<{ uid: string; username: string }> {
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();

  if (!username || !email || !input.password || !input.displayName) {
    throw new Error('Identifiant, email, mot de passe et nom affiché sont obligatoires');
  }
  if (input.password.length < 6) {
    throw new Error('Le mot de passe doit contenir au moins 6 caractères');
  }

  // Check username uniqueness
  const usernameRef = doc(db, 'usernames', username);
  const existing = await getDoc(usernameRef);
  if (existing.exists()) {
    throw new Error('Cet identifiant est déjà utilisé');
  }

  // Create Auth user on secondary instance (admin stays logged in)
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, input.password);
  const uid = cred.user.uid;

  try {
    await updateProfile(cred.user, { displayName: input.displayName });
  } catch {
    // non-blocking
  }

  const permissions =
    input.permissions && Object.keys(input.permissions).length > 0
      ? input.permissions
      : DEFAULT_PERMISSIONS[input.role] || DEFAULT_PERMISSIONS.collaborator;

  const profile: AppUser = {
    uid,
    username,
    email,
    displayName: input.displayName,
    firstName: input.firstName || '',
    lastName: input.lastName || '',
    role: input.role,
    permissions,
    phone: input.phone || '',
    function: input.function || '',
    active: true,
    createdAt: new Date().toISOString(),
    createdBy: createdByUid,
  };

  await setDoc(doc(db, 'users', uid), profile);
  await setDoc(usernameRef, { username, email, uid });

  // Sign out the newly created user from the secondary instance
  try {
    await secondaryAuth.signOut();
  } catch {
    // ignore
  }

  return { uid, username };
}

export async function listUsers(): Promise<AppUser[]> {
  const q = query(collection(db, 'users'), orderBy('displayName'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser));
}

export async function setUserActive(uid: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { active });
}

export async function updateUserRoleAndPermissions(
  uid: string,
  role: UserRole,
  permissions: UserPermissions
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { role, permissions });
}

export async function updateUserProfile(
  uid: string,
  data: Partial<Pick<AppUser, 'displayName' | 'firstName' | 'lastName' | 'phone' | 'function'>>
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), data);
}

export async function sendResetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Remove username mapping + mark user inactive.
 * Full Auth deletion requires Admin SDK (Blaze). On Spark we suspend.
 */
export async function suspendUser(uid: string, username: string): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { active: false });
  // Keep username mapping so we can reactivate later if needed
}
