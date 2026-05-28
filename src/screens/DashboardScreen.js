// src/screens/DashboardScreen.js
import React, { useState, useEffect } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity,
    StyleSheet, RefreshControl
} from 'react-native';
import {
    collection, query, where, getDocs, orderBy
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_TASKS } from '../constants/tasks';
import { format, subDays } from 'date-fns';
import { it } from 'date-fns/locale';
import { logout } from '../services/auth';

export default function DashboardScreen({ navigation }) {
    const { profile } = useAuth();
    const [records, setRecords] = useState([]);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [refreshing, setRefreshing] = useState(false);

    async function loadRecords(date) {
        if (!profile?.sedeId) return;
        const dateStr = date.toISOString().split('T')[0];
        const q = query(
            collection(db, 'sedi', profile.sedeId, 'records'),
            where('date', '==', dateStr)
        );
        const snap = await getDocs(q);
        setRecords(snap.docs.map(d => d.data()));
    }

    useEffect(() => {
        loadRecords(selectedDate);
    }, [selectedDate, profile?.sedeId]);

    async function onRefresh() {
        setRefreshing(true);
        await loadRecords(selectedDate);
        setRefreshing(false);
    }

    // Calcola statistiche
    const completedIds = records.map(r => r.taskId);
    const doneTasks = DEFAULT_TASKS.filter(t => completedIds.includes(t.id));
    const missingTasks = DEFAULT_TASKS.filter(t => !completedIds.includes(t.id));
    const anomalies = records.filter(r => !r.isConform);

    // Ultimi 7 giorni per selettore date
    const days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i));

    return (
        <View style={s.container}>
            {/* Header */}
            <View style={s.header}>
                <View>
                    <Text style={s.headerTitle}>Riepilogo</Text>
                    <Text style={s.headerSub}>{profile?.sedeName}</Text>
                </View>
                <View style={s.headerActions}>
                    <TouchableOpacity
                        style={s.iconBtn}
                        onPress={() => navigation.navigate('CreateAccount')}
                        activeOpacity={0.7}
                    >
                        <Text style={s.iconBtnText}>👤+</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={s.iconBtn}
                        onPress={() => logout()}
                        activeOpacity={0.7}
                    >
                        <Text style={s.logoutIcon}>Esci</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                contentContainerStyle={s.content}
            >
                {/* Selettore data */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dateScroll}>
                    {days.map(day => {
                        const isSelected = day.toISOString().split('T')[0] === selectedDate.toISOString().split('T')[0];
                        const isToday = day.toISOString().split('T')[0] === new Date().toISOString().split('T')[0];
                        return (
                            <TouchableOpacity
                                key={day.toISOString()}
                                style={[s.dayBtn, isSelected && s.dayBtnActive]}
                                onPress={() => setSelectedDate(day)}
                                activeOpacity={0.7}
                            >
                                <Text style={[s.dayName, isSelected && s.dayTextActive]}>
                                    {isToday ? 'Oggi' : format(day, 'EEE', { locale: it })}
                                </Text>
                                <Text style={[s.dayNum, isSelected && s.dayTextActive]}>
                                    {format(day, 'd MMM', { locale: it })}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {/* Statistiche */}
                <View style={s.statsRow}>
                    <StatCard num={doneTasks.length} label="Completati" color="#3B6D11" bg="#EAF3DE" />
                    <StatCard num={missingTasks.length} label="Mancanti" color="#A32D2D" bg="#FCEBEB" />
                    <StatCard num={anomalies.length} label="Anomalie" color="#854F0B" bg="#FAEEDA" />
                </View>

                {/* Anomalie */}
                {anomalies.length > 0 && (
                    <>
                        <Text style={s.sectionLabel}>⚠ Anomalie rilevate</Text>
                        {anomalies.map((r, i) => (
                            <AnomalyCard key={i} record={r} />
                        ))}
                    </>
                )}

                {/* Controlli mancanti */}
                {missingTasks.length > 0 && (
                    <>
                        <Text style={s.sectionLabel}>❌ Controlli mancanti</Text>
                        <View style={s.listCard}>
                            {missingTasks.map((t, i) => (
                                <View
                                    key={t.id}
                                    style={[s.listRow, i === missingTasks.length - 1 && { borderBottomWidth: 0 }]}
                                >
                                    <Text style={s.listIcon}>{t.icon}</Text>
                                    <View style={s.listInfo}>
                                        <Text style={s.listTitle}>{t.title}</Text>
                                        <Text style={s.listSub}>{t.location}</Text>
                                    </View>
                                    <View style={s.badgeMissing}>
                                        <Text style={s.badgeMissingText}>Mancante</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </>
                )}

                {/* Controlli completati */}
                {doneTasks.length > 0 && (
                    <>
                        <Text style={s.sectionLabel}>✅ Completati</Text>
                        <View style={s.listCard}>
                            {doneTasks.map((t, i) => {
                                const rec = records.find(r => r.taskId === t.id);
                                return (
                                    <View
                                        key={t.id}
                                        style={[s.listRow, i === doneTasks.length - 1 && { borderBottomWidth: 0 }]}
                                    >
                                        <Text style={s.listIcon}>{t.icon}</Text>
                                        <View style={s.listInfo}>
                                            <Text style={s.listTitle}>{t.title}</Text>
                                            <Text style={s.listSub}>{rec?.operator?.name} · {rec?.time}</Text>
                                        </View>
                                        <View style={s.badgeDone}>
                                            <Text style={s.badgeDoneText}>Fatto</Text>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    </>
                )}

                {/* Nessun dato */}
                {records.length === 0 && (
                    <View style={s.empty}>
                        <Text style={s.emptyIcon}>📋</Text>
                        <Text style={s.emptyTitle}>Nessun controllo registrato</Text>
                        <Text style={s.emptySub}>
                            {format(selectedDate, "d MMMM yyyy", { locale: it })}
                        </Text>
                    </View>
                )}

            </ScrollView>
        </View>
    );
}

function StatCard({ num, label, color, bg }) {
    return (
        <View style={[s.statCard, { backgroundColor: bg }]}>
            <Text style={[s.statNum, { color }]}>{num}</Text>
            <Text style={[s.statLabel, { color }]}>{label}</Text>
        </View>
    );
}

function AnomalyCard({ record }) {
  return (
    <View style={s.anomalyCard}>
      <View style={s.anomalyHeader}>
        <Text style={s.anomalyTitle}>{record.taskTitle}</Text>
        <Text style={s.anomalyTime}>{record.time}</Text>
      </View>
      <Text style={s.anomalyOperator}>👤 {record.operator?.name}</Text>
      {record.fields?.temperatura !== undefined && (
        <Text style={s.anomalyDetail}>🌡️ Temperatura: {record.fields.temperatura}°C</Text>
      )}
      {record.anomaly?.reason && (
        <Text style={s.anomalyDetail}>⚠ Motivo: {record.anomaly.reason}</Text>
      )}
      {record.anomaly?.action && (
        <Text style={s.anomalyDetail}>✓ Azione: {record.anomaly.action}</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f4f4' },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },     headerTitle: { fontSize: 20, fontWeight: '700', color: '#111' },
    headerSub: { fontSize: 12, color: '#888', marginTop: 2 },
    content: { padding: 14, gap: 10, paddingBottom: 40 },
    dateScroll: { marginBottom: 4 },
    dayBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 0.5, borderColor: '#e0e0e0', marginRight: 8, alignItems: 'center' },
    dayBtnActive: { backgroundColor: '#185FA5', borderColor: '#185FA5' },
    dayName: { fontSize: 11, color: '#888', fontWeight: '500' },
    dayNum: { fontSize: 12, color: '#111', fontWeight: '600', marginTop: 2 },
    dayTextActive: { color: '#fff' },
    statsRow: { flexDirection: 'row', gap: 8 },
    statCard: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
    statNum: { fontSize: 28, fontWeight: '700' },
    statLabel: { fontSize: 11, fontWeight: '600', marginTop: 2 },
    sectionLabel: { fontSize: 11, fontWeight: '600', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 6 },
    listCard: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 0.5, borderColor: '#e8e8e8', overflow: 'hidden' },
    listRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0', gap: 10 },
    listIcon: { fontSize: 20 },
    listInfo: { flex: 1 },
    listTitle: { fontSize: 14, fontWeight: '500', color: '#111' },
    listSub: { fontSize: 12, color: '#888', marginTop: 2 },
    badgeMissing: { backgroundColor: '#FCEBEB', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    badgeMissingText: { fontSize: 11, color: '#A32D2D', fontWeight: '600' },
    badgeDone: { backgroundColor: '#EAF3DE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    badgeDoneText: { fontSize: 11, color: '#3B6D11', fontWeight: '600' },
    anomalyCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#F09595', borderLeftWidth: 3, borderLeftColor: '#E24B4A' },
    anomalyHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    anomalyTitle: { fontSize: 14, fontWeight: '700', color: '#111' },
    anomalyTime: { fontSize: 12, color: '#888' },
    anomalyOperator: { fontSize: 13, color: '#555', marginBottom: 6 },
    anomalyDetail: { fontSize: 13, color: '#555', marginTop: 3 },
    empty: { alignItems: 'center', paddingTop: 50, gap: 8 },
    emptyIcon: { fontSize: 40 },
    emptyTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
    emptySub: { fontSize: 13, color: '#888' },
    headerActions: { flexDirection: 'row', gap: 8 },
    iconBtn:    { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
    logoutIcon: { fontSize: 12, fontWeight: '600', color: '#888' },
    iconBtnText:{ fontSize: 14 },
});