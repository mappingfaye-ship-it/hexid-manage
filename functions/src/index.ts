import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();
const auth = admin.auth();

/**
 * Create a new team member account (admin only).
 * Callable: createUser({ username, email, password, displayName, role, permissions? })
 */
export const createUser = functions.https.onCall(async (request) => {
  if (!request.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }

  const caller = await db.collection('users').doc(request.auth.uid).get();
  if (!caller.exists || caller.data()?.role !== 'admin' || !caller.data()?.active) {
    throw new functions.https.HttpsError('permission-denied', 'Admin only');
  }

  const { username, email, password, displayName, role = 'collaborator', permissions } = request.data || {};
  if (!username || !email || !password || !displayName) {
    throw new functions.https.HttpsError('invalid-argument', 'username, email, password, displayName required');
  }

  const cleanUsername = String(username).trim().toLowerCase();

  // Check username uniqueness
  const existing = await db.collection('usernames').where('username', '==', cleanUsername).limit(1).get();
  if (!existing.empty) {
    throw new functions.https.HttpsError('already-exists', 'Username already taken');
  }

  const userRecord = await auth.createUser({
    email: String(email).trim().toLowerCase(),
    password: String(password),
    displayName: String(displayName),
  });

  const defaultPerms: Record<string, boolean> = {};
  // Minimal defaults; admin can refine later
  const basePerms = permissions || {
    'projects.view': true,
    'clients.view': true,
    'equipment.view': true,
    'calendar.view': true,
    'messages.view': true,
    'tasks.view': true,
    'documents.view': true,
  };

  await db.collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    username: cleanUsername,
    email: userRecord.email,
    displayName: String(displayName),
    role,
    permissions: basePerms,
    active: true,
    createdAt: new Date().toISOString(),
    createdBy: request.auth.uid,
  });

  await db.collection('usernames').doc(cleanUsername).set({
    username: cleanUsername,
    email: userRecord.email,
    uid: userRecord.uid,
  });

  return { uid: userRecord.uid, username: cleanUsername };
});

/**
 * Resolve username to email for login (optional hardening).
 * Prefer this over open usernames collection in production.
 */
export const resolveUsername = functions.https.onCall(async (request) => {
  const username = String(request.data?.username || '').trim().toLowerCase();
  if (!username) {
    throw new functions.https.HttpsError('invalid-argument', 'username required');
  }
  // Simple rate-limit placeholder — use App Check + proper limiting in production
  const snap = await db.collection('usernames').where('username', '==', username).limit(1).get();
  if (snap.empty) {
    // Always return same shape to reduce enumeration signal (still imperfect)
    throw new functions.https.HttpsError('not-found', 'Invalid credentials');
  }
  return { email: snap.docs[0].data().email };
});
