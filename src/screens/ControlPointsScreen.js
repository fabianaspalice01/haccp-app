// src/screens/ControlPointsScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Modal, TextInput, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';

const TYPES = [
  { id: 'frigo',   label: 'Frigo',   icon: '🧊', min: 0,   max: 4   },
  { id: 'freezer', label: 'Freezer', icon: '❄️', min: -22, max: -18 },
  { id: 'cella',   label: 'Cella',   icon: '🏭', min: 0,   max: 8   },
  { id: 'custom',  label: 'Custom',  icon: '⚙️', min: 0,   max: 10  },
];

export default function ControlPointsScreen() {
  const { profile } = useAuth();
  const [points, setPoints]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showAdd, setShowAdd]   = useState(false);
  const [qrTarget, setQrTarget] = useState(null);
  const [sharing, setSharing]   = useState(false);
  const qrRef = useRef(null);

  // form
  const [name, setName]         = useState('');
  const [type, setType]         = useState(TYPES[0]);
  const [minT, setMinT]         = useState('0');
  const [maxT, setMaxT]         = useState('4');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [saving, setSaving]     = useState(false);

  async function load() {
    if (!profile?.sedeId) { setLoading(false); return; }
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'sedi', profile.sedeId, 'controlPoints'));
      setPoints(snap.docs.map(d => ({ docId: d.id, ...d.data() })));
    } catch (e) {
      Alert.alert('Errore', 'Impossibile caricare i punti di controllo. Controlla le regole Firestore.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [profile?.sedeId]);

  function pickType(t) {
    setType(t);
    if (t.id !== 'custom') {
      setMinT(String(t.min));
      setMaxT(String(t.max));
    }
  }

  function resetForm() {
    setName('');
    setType(TYPES[0]);
    setMinT('0');
    setMaxT('4');
    setScheduleTime('09:00');
  }

  async function handleAdd() {
    if (!name.trim()) {
      Alert.alert('Attenzione', 'Inserisci un nome.');
      return;
    }
    const min = parseFloat(minT.replace(',', '.'));
    const max = parseFloat(maxT.replace(',', '.'));
    if (isNaN(min) || isNaN(max) || min >= max) {
      Alert.alert('Attenzione', 'Temperature non valide (min deve essere < max).');
      return;
    }
    setSaving(true);
    try {
      const qrCode = 'HACCP_CP_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6).toUpperCase();
      const point  = {
        name: name.trim(),
        type: type.id,
        typeLabel: type.label,
        icon: type.icon,
        threshold: { min, max },
        scheduleTime: scheduleTime.trim() || '09:00',
        qrCode,
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, 'sedi', profile.sedeId, 'controlPoints'), point);
      setPoints(prev => [...prev, { docId: ref.id, ...point }]);
      setShowAdd(false);
      resetForm();
    } catch (e) {
      Alert.alert('Errore', 'Impossibile salvare. Riprova.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(p) {
    Alert.alert(
      'Elimina',
      `Eliminare "${p.name}"?`,
      [
        { text: 'Annulla', style: 'cancel' },
        {
          text: 'Elimina', style: 'destructive',
          onPress: async () => {
            await deleteDoc(doc(db, 'sedi', profile.sedeId, 'controlPoints', p.docId));
            setPoints(prev => prev.filter(x => x.docId !== p.docId));
          },
        },
      ]
    );
  }

  async function handleShare() {
    if (!qrRef.current) return;
    setSharing(true);
    qrRef.current.toDataURL(async (data) => {
      try {
        // toDataURL può restituire "data:image/png;base64,XXX" oppure solo "XXX"
        const base64 = data.includes(',') ? data.split(',')[1] : data;
        const safeName = (qrTarget?.name ?? 'qr').replace(/[^a-zA-Z0-9]/g, '_');
        const path = FileSystem.cacheDirectory + 'QR_' + safeName + '.png';
        await FileSystem.writeAsStringAsync(path, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const available = await Sharing.isAvailableAsync();
        if (!available) {
          Alert.alert('Non disponibile', 'La condivisione non è supportata su questo dispositivo.');
          return;
        }
        await Sharing.shareAsync(path, {
          mimeType: 'image/png',
          dialogTitle: 'Salva o stampa QR Code',
        });
      } catch (e) {
        console.error('QR share error:', e);
        Alert.alert('Errore', e.message ?? 'Impossibile salvare il QR. Riprova.');
      } finally {
        setSharing(false);
      }
    });
  }

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Punti di controllo</Text>
          <Text style={s.headerSub}>{profile?.sedeName}</Text>
        </View>
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator color="#185FA5" size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          {points.length === 0 && (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>🌡️</Text>
              <Text style={s.emptyTitle}>Nessun punto di controllo</Text>
              <Text style={s.emptySub}>
                Aggiungi frigoriferi e celle. Ogni punto avrà un QR code da stampare e applicare.
              </Text>
            </View>
          )}

          {points.map(p => (
            <View key={p.docId} style={s.card}>
              <Text style={s.cardIcon}>{p.icon}</Text>
              <View style={s.cardInfo}>
                <Text style={s.cardName}>{p.name}</Text>
                <Text style={s.cardSub}>{p.typeLabel} · {p.threshold.min}°C / {p.threshold.max}°C</Text>
              </View>
              <TouchableOpacity style={s.qrBtn} onPress={() => setQrTarget(p)}>
                <Text style={s.qrBtnText}>⬜ QR</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.delBtn} onPress={() => confirmDelete(p)}>
                <Text style={s.delBtnText}>🗑</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={() => setShowAdd(true)} activeOpacity={0.85}>
        <Text style={s.fabText}>+</Text>
      </TouchableOpacity>

      {/* ─── Modal: Aggiungi ──────────────────────────────────────── */}
      <Modal
        visible={showAdd}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setShowAdd(false); resetForm(); }}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.modal}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Nuovo punto di controllo</Text>
              <TouchableOpacity onPress={() => { setShowAdd(false); resetForm(); }}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={s.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={s.label}>Nome</Text>
              <TextInput
                style={s.input}
                placeholder="Es. Frigo cucina, Cella carni…"
                placeholderTextColor="#aaa"
                value={name}
                onChangeText={setName}
              />

              <Text style={s.label}>Tipo</Text>
              <View style={s.typeGrid}>
                {TYPES.map(t => (
                  <TouchableOpacity
                    key={t.id}
                    style={[s.typeCard, type.id === t.id && s.typeCardActive]}
                    onPress={() => pickType(t)}
                    activeOpacity={0.7}
                  >
                    <Text style={s.typeCardIcon}>{t.icon}</Text>
                    <Text style={[s.typeCardLabel, type.id === t.id && s.typeCardLabelActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={s.label}>Soglie temperatura</Text>
              <View style={s.tempRow}>
                <View style={s.tempBlock}>
                  <Text style={s.tempHint}>Min (°C)</Text>
                  <TextInput
                    style={s.tempInput}
                    value={minT}
                    onChangeText={setMinT}
                    keyboardType="numbers-and-punctuation"
                    placeholderTextColor="#aaa"
                  />
                </View>
                <Text style={s.tempDash}>–</Text>
                <View style={s.tempBlock}>
                  <Text style={s.tempHint}>Max (°C)</Text>
                  <TextInput
                    style={s.tempInput}
                    value={maxT}
                    onChangeText={setMaxT}
                    keyboardType="numbers-and-punctuation"
                    placeholderTextColor="#aaa"
                  />
                </View>
              </View>

              <Text style={s.label}>Orario controllo</Text>
              <TextInput
                style={s.input}
                placeholder="Es. 09:00"
                placeholderTextColor="#aaa"
                value={scheduleTime}
                onChangeText={setScheduleTime}
                keyboardType="numbers-and-punctuation"
              />

              <TouchableOpacity
                style={[s.saveBtn, saving && { opacity: 0.6 }]}
                onPress={handleAdd}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.saveBtnText}>Salva punto di controllo</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── Modal: QR Code ──────────────────────────────────────── */}
      <Modal
        visible={!!qrTarget}
        animationType="fade"
        transparent
        onRequestClose={() => setQrTarget(null)}
      >
        <View style={s.qrOverlay}>
          <View style={s.qrBox}>
            <Text style={s.qrName}>{qrTarget?.name}</Text>
            <Text style={s.qrMeta}>
              {qrTarget?.typeLabel} · {qrTarget?.threshold?.min}°C / {qrTarget?.threshold?.max}°C
            </Text>
            {qrTarget && (
              <View style={s.qrWrap}>
                <QRCode
                  value={qrTarget.qrCode}
                  size={200}
                  getRef={(ref) => { qrRef.current = ref; }}
                />
              </View>
            )}
            <Text style={s.qrHint}>Stampa e applica sul punto di controllo</Text>
            <TouchableOpacity
              style={[s.shareBtn, sharing && { opacity: 0.6 }]}
              onPress={handleShare}
              disabled={sharing}
              activeOpacity={0.8}
            >
              {sharing
                ? <ActivityIndicator color="#fff" />
                : <Text style={s.shareBtnText}>💾 Salva / Stampa</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={s.qrCloseBtn} onPress={() => setQrTarget(null)} activeOpacity={0.8}>
              <Text style={s.qrCloseBtnText}>Chiudi</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#f4f4f4' },
  header:           { paddingHorizontal: 16, paddingTop: 52, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
  headerTitle:      { fontSize: 20, fontWeight: '700', color: '#111' },
  headerSub:        { fontSize: 12, color: '#888', marginTop: 2 },
  center:           { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content:          { padding: 14, gap: 10, paddingBottom: 90 },
  empty:            { alignItems: 'center', paddingTop: 60, gap: 10, paddingHorizontal: 30 },
  emptyIcon:        { fontSize: 44 },
  emptyTitle:       { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySub:         { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20 },

  card:             { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e8e8e8', gap: 10 },
  cardIcon:         { fontSize: 26 },
  cardInfo:         { flex: 1 },
  cardName:         { fontSize: 15, fontWeight: '600', color: '#111' },
  cardSub:          { fontSize: 12, color: '#888', marginTop: 2 },
  qrBtn:            { backgroundColor: '#EBF2FB', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  qrBtnText:        { fontSize: 12, color: '#185FA5', fontWeight: '600' },
  delBtn:           { paddingHorizontal: 6, paddingVertical: 6 },
  delBtnText:       { fontSize: 18 },

  fab:              { position: 'absolute', bottom: 28, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#185FA5', alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  fabText:          { fontSize: 30, color: '#fff', lineHeight: 34 },

  modal:            { flex: 1, backgroundColor: '#f4f4f4' },
  modalHeader:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 20, paddingBottom: 14, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
  modalTitle:       { fontSize: 17, fontWeight: '700', color: '#111' },
  modalClose:       { fontSize: 18, color: '#888', padding: 4 },
  modalBody:        { padding: 18, gap: 12, paddingBottom: 40 },

  label:            { fontSize: 12, fontWeight: '600', color: '#888', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 },
  input:            { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 15, borderWidth: 0.5, borderColor: '#ddd', color: '#111' },

  typeGrid:         { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeCard:         { flex: 1, minWidth: '40%', alignItems: 'center', paddingVertical: 12, borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd', backgroundColor: '#fff', gap: 4 },
  typeCardActive:   { borderColor: '#185FA5', backgroundColor: '#EBF2FB' },
  typeCardIcon:     { fontSize: 22 },
  typeCardLabel:    { fontSize: 12, fontWeight: '500', color: '#555' },
  typeCardLabelActive: { color: '#185FA5', fontWeight: '700' },

  tempRow:          { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tempBlock:        { flex: 1, gap: 4 },
  tempHint:         { fontSize: 11, color: '#888' },
  tempInput:        { backgroundColor: '#fff', borderRadius: 10, padding: 12, fontSize: 16, fontWeight: '600', borderWidth: 0.5, borderColor: '#ddd', color: '#111', textAlign: 'center' },
  tempDash:         { fontSize: 20, color: '#aaa', marginTop: 14 },

  saveBtn:          { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8 },
  saveBtnText:      { color: '#fff', fontSize: 16, fontWeight: '600' },

  qrOverlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  qrBox:            { backgroundColor: '#fff', borderRadius: 20, padding: 28, alignItems: 'center', width: '100%', gap: 8 },
  qrName:           { fontSize: 18, fontWeight: '700', color: '#111', textAlign: 'center' },
  qrMeta:           { fontSize: 13, color: '#888' },
  qrWrap:           { marginVertical: 16, padding: 16, borderWidth: 0.5, borderColor: '#e0e0e0', borderRadius: 12 },
  qrHint:           { fontSize: 12, color: '#aaa', textAlign: 'center' },
  shareBtn:         { backgroundColor: '#185FA5', borderRadius: 10, paddingVertical: 13, paddingHorizontal: 32, width: '100%', alignItems: 'center' },
  shareBtnText:     { color: '#fff', fontWeight: '600', fontSize: 15 },
  qrCloseBtn:       { marginTop: 4, borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingVertical: 11, paddingHorizontal: 32, width: '100%', alignItems: 'center' },
  qrCloseBtnText:   { color: '#888', fontWeight: '500', fontSize: 15 },
});
