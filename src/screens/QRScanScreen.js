// src/screens/QRScanScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { DEFAULT_TASKS } from '../constants/tasks';

export default function QRScanScreen({ navigation }) {
  const { profile } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned]   = useState(false);
  const [looking, setLooking]   = useState(false);

  useEffect(() => {
    if (permission && !permission.granted) requestPermission();
  }, [permission]);

  async function handleBarCodeScanned({ data }) {
    if (scanned) return;
    setScanned(true);

    // 1. Cerca nei task statici
    const staticTask = DEFAULT_TASKS.find(t => t.qrCode === data);
    if (staticTask) {
      navigation.replace('Task', { task: staticTask });
      return;
    }

    // 2. Cerca nei punti di controllo dinamici in Firestore
    setLooking(true);
    try {
      const q    = query(
        collection(db, 'sedi', profile.sedeId, 'controlPoints'),
        where('qrCode', '==', data)
      );
      const snap = await getDocs(q);

      if (!snap.empty) {
        const cp   = { docId: snap.docs[0].id, ...snap.docs[0].data() };
        const task = {
          id:             cp.docId,
          title:          cp.name,
          icon:           cp.icon ?? '🌡️',
          color:          '#E1F5EE',
          location:       cp.name,
          temperatura:    true,
          threshold:      cp.threshold,
          anomalyReasons: ['Porta lasciata aperta', 'Guasto tecnico', 'Carico eccessivo', 'Altro'],
          anomalyActions: ['Merce spostata in altro frigo', 'Chiamata tecnico', 'Avvisato responsabile', 'Merce smaltita'],
        };
        navigation.replace('Task', { task });
        return;
      }
    } catch (e) {
      console.error('Errore ricerca punto di controllo:', e);
    } finally {
      setLooking(false);
    }

    // 3. QR non riconosciuto
    Alert.alert(
      'QR non riconosciuto',
      `Codice: ${data}`,
      [
        { text: 'Riprova',  onPress: () => setScanned(false) },
        { text: 'Annulla',  onPress: () => navigation.goBack() },
      ]
    );
  }

  if (!permission) {
    return (
      <View style={s.center}>
        <Text style={s.text}>Caricamento fotocamera…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={s.center}>
        <Text style={s.title}>Accesso fotocamera</Text>
        <Text style={s.text}>Necessario per scansionare i QR sui punti di controllo</Text>
        <TouchableOpacity style={s.btn} onPress={requestPermission}>
          <Text style={s.btnText}>Consenti accesso</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btnOutline} onPress={() => navigation.goBack()}>
          <Text style={s.btnOutlineText}>Annulla</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={s.container}>
      <CameraView
        style={s.camera}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />

      {/* Overlay */}
      <View style={s.overlay}>
        <View style={s.shade} />
        <View style={s.middleRow}>
          <View style={s.shade} />
          <View style={s.viewfinder}>
            <View style={[s.corner, s.topLeft]} />
            <View style={[s.corner, s.topRight]} />
            <View style={[s.corner, s.bottomLeft]} />
            <View style={[s.corner, s.bottomRight]} />
          </View>
          <View style={s.shade} />
        </View>
        <View style={[s.shade, s.bottomShade]}>
          {looking ? (
            <ActivityIndicator color="#fff" size="large" />
          ) : (
            <Text style={s.hint}>Avvicina il QR applicato sul punto di controllo</Text>
          )}
          <TouchableOpacity style={s.cancelBtn} onPress={() => navigation.goBack()}>
            <Text style={s.cancelText}>Annulla</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const VF = 220;
const C  = 22;
const B  = 3;

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#000' },
  camera:      { ...StyleSheet.absoluteFillObject },
  overlay:     { flex: 1 },
  shade:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  middleRow:   { flexDirection: 'row', height: VF },
  viewfinder:  { width: VF, height: VF },
  corner:      { position: 'absolute', width: C, height: C, borderColor: '#fff' },
  topLeft:     { top: 0,    left: 0,  borderTopWidth: B,    borderLeftWidth: B   },
  topRight:    { top: 0,    right: 0, borderTopWidth: B,    borderRightWidth: B  },
  bottomLeft:  { bottom: 0, left: 0,  borderBottomWidth: B, borderLeftWidth: B   },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: B, borderRightWidth: B  },
  bottomShade: { alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 30 },
  hint:        { color: '#fff', fontSize: 14, textAlign: 'center', paddingHorizontal: 40 },
  cancelBtn:   { paddingHorizontal: 28, paddingVertical: 12, borderRadius: 24, borderWidth: 1, borderColor: '#fff' },
  cancelText:  { color: '#fff', fontSize: 15 },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 28, backgroundColor: '#f4f4f4' },
  title:       { fontSize: 18, fontWeight: '700', color: '#111' },
  text:        { fontSize: 14, color: '#666', textAlign: 'center' },
  btn:         { backgroundColor: '#185FA5', borderRadius: 10, padding: 14, alignItems: 'center', width: '100%' },
  btnText:     { color: '#fff', fontSize: 15, fontWeight: '600' },
  btnOutline:  { borderWidth: 1, borderColor: '#185FA5', borderRadius: 10, padding: 14, alignItems: 'center', width: '100%' },
  btnOutlineText: { color: '#185FA5', fontSize: 15, fontWeight: '600' },
});
