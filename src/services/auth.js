// src/services/auth.js
import { initializeApp, getApps } from 'firebase/app';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig } from '../config/firebase';

function getSecondaryAuth() {
  const existing = getApps().find(a => a.name === 'secondary');
  if (existing) return getAuth(existing);
  return getAuth(initializeApp(firebaseConfig, 'secondary'));
}

export async function login(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await cred.user.getIdToken(true); // forza refresh token prima di leggere Firestore
  const profile = await getUserProfile(cred.user.uid);
  return { user: cred.user, profile };
}

export async function logout() {
  await signOut(auth);
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) throw new Error('Profilo non trovato');
  return snap.data();
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function createAccount({ email, password, name, sedeId, sedeName }) {
  const secondaryAuth = getSecondaryAuth();
  const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
  await setDoc(doc(db, 'users', cred.user.uid), { name, sedeId, sedeName });
  await secondaryAuth.signOut();
}