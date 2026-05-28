// src/screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar
} from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { DEFAULT_TASKS } from '../constants/tasks';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

export default function HomeScreen({ navigation }) {
  const { profile, user } = useAuth();
  const [records, setRecords]             = useState([]);
  const [controlPoints, setControlPoints] = useState([]);

  // Ascolta in tempo reale i controlli completati oggi
  useEffect(() => {
    if (!profile?.sedeId) return;
    const today = new Date().toISOString().split('T')[0];
    const q = query(
      collection(db, 'sedi', profile.sedeId, 'records'),
      where('date', '==', today)
    );
    const unsub = onSnapshot(q, snap => {
      setRecords(snap.docs.map(d => d.data()));
    });
    return unsub;
  }, [profile?.sedeId]);

  // Ascolta in tempo reale i punti di controllo (frigo, cella, ecc.)
  useEffect(() => {
    if (!profile?.sedeId) return;
    const unsub = onSnapshot(
      collection(db, 'sedi', profile.sedeId, 'controlPoints'),
      snap => setControlPoints(snap.docs.map(d => ({ docId: d.id, ...d.data() })))
    );
    return unsub;
  }, [profile?.sedeId]);

  // Converte i control point in task dinamici
  const cpTasks = controlPoints.map(cp => ({
    id: cp.qrCode,
    title: `Temperatura ${cp.name}`,
    icon: cp.icon,
    color: '#E1F5EE',
    location: cp.name,
    scheduleTime: cp.scheduleTime ?? '09:00',
    qrCode: cp.qrCode,
    temperatura: true,
    threshold: cp.threshold,
    anomalyReasons: ['Porta lasciata aperta', 'Guasto tecnico', 'Carico eccessivo', 'Altro'],
    anomalyActions: ['Merce spostata in altro frigo', 'Chiamata tecnico', 'Avvisato responsabile', 'Merce smaltita'],
  }));

  const allTasks = [...DEFAULT_TASKS, ...cpTasks];

  // Calcola lo stato di ogni scheda
  const tasks = allTasks.map(task => {
    const done = records.find(r => r.taskId === task.id);
    if (done) return { ...task, status: 'done', record: done };

    const now = new Date();
    if (task.scheduleTime) {
      const [h, m] = task.scheduleTime.split(':').map(Number);
      const deadline = new Date();
      deadline.setHours(h, m, 0, 0);
      if (now > deadline) return { ...task, status: 'overdue' };
      const warn = new Date(deadline.getTime() - 30 * 60 * 1000);
      if (now > warn) return { ...task, status: 'urgent' };
    }
    return { ...task, status: 'pending' };
  });

  const done    = tasks.filter(t => t.status === 'done').length;
  const total   = tasks.length;
  const overdue = tasks.filter(t => t.status === 'overdue').length;
  const progress = total > 0 ? done / total : 0;

  const overdueTasks  = tasks.filter(t => t.status === 'overdue');
  const urgentTasks   = tasks.filter(t => t.status === 'urgent');
  const pendingTasks  = tasks.filter(t => t.status === 'pending');
  const doneTasks     = tasks.filter(t => t.status === 'done');

  return (
    <View style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Da fare adesso</Text>
          <Text style={s.headerSub}>
            {format(new Date(), "EEE d MMM", { locale: it })} · {profile?.sedeName ?? ''}
          </Text>
        </View>
        {overdue > 0 && (
          <View style={s.badgeDanger}>
            <Text style={s.badgeDangerText}>{overdue} scaduti</Text>
          </View>
        )}
      </View>

      {/* Barra progresso */}
      <View style={s.progressRow}>
        <View style={s.progressBg}>
          <View style={[s.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
        <Text style={s.progressLabel}>{done}/{total}</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {overdueTasks.length > 0 && <>
          <Text style={s.section}>⚡ Scaduti</Text>
          {overdueTasks.map(t => <TaskCard key={t.id} task={t} onPress={() => navigation.navigate('Task', { task: t })} />)}
        </>}

        {urgentTasks.length > 0 && <>
          <Text style={s.section}>⏰ In scadenza</Text>
          {urgentTasks.map(t => <TaskCard key={t.id} task={t} onPress={() => navigation.navigate('Task', { task: t })} />)}
        </>}

        {pendingTasks.length > 0 && <>
          <Text style={s.section}>📋 Da completare</Text>
          {pendingTasks.map(t => <TaskCard key={t.id} task={t} onPress={() => navigation.navigate('Task', { task: t })} />)}
        </>}

        {doneTasks.length > 0 && <>
          <Text style={s.section}>✔ Completati</Text>
          {doneTasks.map(t => <TaskCard key={t.id} task={t} onPress={() => navigation.navigate('Task', { task: t })} />)}
        </>}
      </ScrollView>
    </View>
  );
}

const STATUS = {
  done:    { label: 'Fatto',        bg: '#EAF3DE', color: '#3B6D11' },
  overdue: { label: 'Scaduto',      bg: '#FCEBEB', color: '#A32D2D' },
  urgent:  { label: 'In scadenza',  bg: '#FAEEDA', color: '#854F0B' },
  pending: { label: 'Pendente',     bg: '#f0f0f0', color: '#555'    },
};

function TaskCard({ task, onPress }) {
  const cfg = STATUS[task.status];
  const isDone = task.status === 'done';

  return (
    <TouchableOpacity
      style={[s.card, task.status === 'overdue' && s.cardOverdue, isDone && s.cardDone]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[s.iconBox, { backgroundColor: task.color }]}>
        <Text style={s.iconText}>{task.icon}</Text>
      </View>
      <View style={s.cardInfo}>
        <Text style={s.cardTitle}>{task.title}</Text>
        <Text style={s.cardSub}>
          {isDone
            ? `${task.record?.operator?.name} · ${task.record?.time}`
            : task.location}
        </Text>
      </View>
      <View style={[s.badge, { backgroundColor: cfg.bg }]}>
        <Text style={[s.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#f4f4f4' },
  header:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
  headerTitle:     { fontSize: 20, fontWeight: '700', color: '#111' },
  headerSub:       { fontSize: 12, color: '#888', marginTop: 2 },
  badgeDanger:     { backgroundColor: '#FCEBEB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeDangerText: { fontSize: 12, color: '#A32D2D', fontWeight: '600' },
  progressRow:     { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff' },
  progressBg:      { flex: 1, height: 4, backgroundColor: '#e8e8e8', borderRadius: 2, overflow: 'hidden' },
  progressFill:    { height: '100%', backgroundColor: '#185FA5', borderRadius: 2 },
  progressLabel:   { fontSize: 12, color: '#999', width: 36, textAlign: 'right' },
  content:         { padding: 14, gap: 6, paddingBottom: 30 },
  section:         { fontSize: 11, fontWeight: '600', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 10, marginBottom: 4 },
  card:            { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e8e8e8' },
  cardOverdue:     { borderLeftWidth: 3, borderLeftColor: '#E24B4A' },
  cardDone:        { opacity: 0.55 },
  iconBox:         { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  iconText:        { fontSize: 20 },
  cardInfo:        { flex: 1 },
  cardTitle:       { fontSize: 15, fontWeight: '500', color: '#111' },
  cardSub:         { fontSize: 12, color: '#888', marginTop: 2 },
  badge:           { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20 },
  badgeText:       { fontSize: 11, fontWeight: '600' },
});