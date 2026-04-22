// src/services/records.js
import {
  collection, addDoc, query, where,
  getDocs, orderBy, onSnapshot, doc, deleteDoc
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Salva una registrazione HACCP
export async function saveRecord({ sedeId, taskId, taskTitle, operator, fields, anomaly }) {
  const now = new Date();
  const record = {
    taskId,
    taskTitle,
    operator: { uid: operator.uid, name: operator.name },
    date:      now.toISOString().split('T')[0],
    time:      now.toLocaleTimeString('it', { hour: '2-digit', minute: '2-digit' }),
    timestamp: now,
    fields,
    isConform: !anomaly,
    anomaly:   anomaly || null,
    status:    'completed',
  };
  await addDoc(collection(db, 'sedi', sedeId, 'records'), record);
  return record;
}

// Ascolta in tempo reale i record di oggi
export function subscribeTodayRecords(sedeId, callback) {
  const today = new Date().toISOString().split('T')[0];
  const q = query(
    collection(db, 'sedi', sedeId, 'records'),
    where('date', '==', today)
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => d.data()));
  });
}

// Recupera i record per una data specifica
export async function getRecordsByDate(sedeId, date) {
  const q = query(
    collection(db, 'sedi', sedeId, 'records'),
    where('date', '==', date)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data());
}

// Recupera i record di oggi (una tantum)
export async function getTodayRecords(sedeId) {
  const today = new Date().toISOString().split('T')[0];
  return getRecordsByDate(sedeId, today);
}

// Recupera anomalie aperte
export async function getOpenAnomalies(sedeId) {
  const q = query(
    collection(db, 'sedi', sedeId, 'records'),
    where('isConform', '==', false)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ docId: d.id, ...d.data() }));
}

// Punti di controllo fisici (frigo, freezer, ecc.)
export async function getControlPoints(sedeId) {
  const snap = await getDocs(
    collection(db, 'sedi', sedeId, 'controlPoints')
  );
  return snap.docs.map(d => ({ docId: d.id, ...d.data() }));
}

export async function addControlPoint(sedeId, point) {
  const ref = await addDoc(
    collection(db, 'sedi', sedeId, 'controlPoints'),
    point
  );
  return ref.id;
}

export async function deleteControlPoint(sedeId, docId) {
  await deleteDoc(doc(db, 'sedi', sedeId, 'controlPoints', docId));
}