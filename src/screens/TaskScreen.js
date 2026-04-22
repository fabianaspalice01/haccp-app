// src/screens/TaskScreen.js
import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

export default function TaskScreen({ navigation, route }) {
  const { task } = route.params;
  const { user, profile } = useAuth();

  const [fields, setFields]   = useState({});
  const [temp, setTemp]       = useState('');
  const [anomaly, setAnomaly] = useState({ reason: '', action: '' });
  const [saving, setSaving]   = useState(false);

  // Fuori soglia?
  const tempNum    = parseFloat(temp);
  const tempValid  = temp !== '' && !isNaN(tempNum);
  const tempOutOfRange = task.temperatura && tempValid &&
    (tempNum < task.threshold.min || tempNum > task.threshold.max);

  // C'è un'anomalia attiva?
  const hasAnomaly = tempOutOfRange ||
    (task.fields ?? []).some(f => f.type === 'yesno' && fields[f.id] === false);

  // Il bottone è attivo?
  const canSubmit = useMemo(() => {
    if (task.temperatura && temp === '') return false;
    const yesnoFields = (task.fields ?? []).filter(f => f.type === 'yesno');
    if (yesnoFields.some(f => fields[f.id] === undefined)) return false;
    if (hasAnomaly && (!anomaly.reason || !anomaly.action)) return false;
    return true;
  }, [temp, fields, hasAnomaly, anomaly, task]);

  async function handleSubmit() {
    setSaving(true);
    try {
      const now  = new Date();
      const data = {
        taskId:    task.id,
        taskTitle: task.title,
        operator:  { uid: user.uid, name: profile.name },
        date:      now.toISOString().split('T')[0],
        time:      format(now, 'HH:mm'),
        timestamp: now,
        fields:    { ...fields, ...(task.temperatura ? { temperatura: tempNum } : {}) },
        isConform: !hasAnomaly,
        anomaly:   hasAnomaly ? anomaly : null,
      };

      await addDoc(
        collection(db, 'sedi', profile.sedeId, 'records'),
        data
      );

      navigation.replace('Done', {
        taskTitle:     task.title,
        isConform:     !hasAnomaly,
        operatorName:  profile.name,
        location:      task.location,
      });
    } catch (e) {
      Alert.alert('Errore', 'Impossibile salvare. Riprova.');
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.container}>

        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={s.back}>← Turno</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle} numberOfLines={1}>{task.title}</Text>
        </View>

        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">

          {/* Meta */}
          <View style={s.metaRow}>
            <Chip>👤 {profile?.name}</Chip>
            <Chip>🕐 {format(new Date(), 'HH:mm')}</Chip>
            <Chip>📍 {task.location}</Chip>
          </View>

          {/* Temperatura */}
          {task.temperatura && (
            <Card>
              <Text style={s.fieldLabel}>Temperatura rilevata</Text>
              <View style={s.tempRow}>
                <TextInput
                  style={[s.tempInput, tempOutOfRange && s.tempErr, (tempValid && !tempOutOfRange) && s.tempOk]}
                  value={temp}
                  onChangeText={setTemp}
                  keyboardType="decimal-pad"
                  placeholder="—"
                  placeholderTextColor="#bbb"
                />
                <Text style={s.tempUnit}>°C</Text>
              </View>
              <Text style={[s.tempHint,
                !tempValid  && { color: '#999' },
                tempOutOfRange && { color: '#A32D2D', fontWeight: '600' },
                (tempValid && !tempOutOfRange) && { color: '#3B6D11', fontWeight: '600' },
              ]}>
                {!tempValid
                  ? `Soglia: ${task.threshold.min}°C – ${task.threshold.max}°C`
                  : tempOutOfRange
                  ? `✗ Fuori soglia! (${task.threshold.min}°C – ${task.threshold.max}°C)`
                  : `✓ Nella soglia`}
              </Text>
            </Card>
          )}

          {/* Campi Sì/No */}
          {(task.fields ?? []).map(f => (
            <Card key={f.id}>
              <Text style={s.fieldLabel}>{f.label}</Text>
              <View style={s.ynRow}>
                <TouchableOpacity
                  style={[s.ynBtn, fields[f.id] === true  && s.ynYes]}
                  onPress={() => setFields(p => ({ ...p, [f.id]: true }))}
                  activeOpacity={0.7}
                >
                  <Text style={[s.ynText, fields[f.id] === true  && s.ynYesText]}>✓ Sì</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.ynBtn, fields[f.id] === false && s.ynNo]}
                  onPress={() => setFields(p => ({ ...p, [f.id]: false }))}
                  activeOpacity={0.7}
                >
                  <Text style={[s.ynText, fields[f.id] === false && s.ynNoText]}>✗ No</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))}

          {/* Blocco anomalia — appare automaticamente */}
          {hasAnomaly && (
            <View style={s.anomalyBox}>
              <Text style={s.anomalyTitle}>⚠ Anomalia — compilazione obbligatoria</Text>

              <Text style={s.anomalyLabel}>Motivo</Text>
              {(task.anomalyReasons ?? ['Guasto', 'Errore operativo', 'Altro']).map(r => (
                <TouchableOpacity
                  key={r}
                  style={[s.anomalyOption, anomaly.reason === r && s.anomalyOptionActive]}
                  onPress={() => setAnomaly(p => ({ ...p, reason: r }))}
                  activeOpacity={0.7}
                >
                  <Text style={[s.anomalyOptionText, anomaly.reason === r && s.anomalyOptionTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}

              <Text style={[s.anomalyLabel, { marginTop: 14 }]}>Azione intrapresa</Text>
              {(task.anomalyActions ?? ['Avvisato responsabile', 'Prodotto rimosso', 'Tecnico chiamato']).map(a => (
                <TouchableOpacity
                  key={a}
                  style={[s.anomalyOption, anomaly.action === a && s.anomalyOptionActive]}
                  onPress={() => setAnomaly(p => ({ ...p, action: a }))}
                  activeOpacity={0.7}
                >
                  <Text style={[s.anomalyOptionText, anomaly.action === a && s.anomalyOptionTextActive]}>{a}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Firma automatica */}
          <Card>
            <View style={s.signBox}>
              <Text style={s.signName}>{profile?.name}</Text>
              <Text style={s.signSub}>
                Firma automatica · {format(new Date(), "EEE d MMM · HH:mm", { locale: it })} · {task.location}
              </Text>
            </View>
          </Card>

          {/* Bottone submit */}
          <TouchableOpacity
            style={[s.submitBtn, !canSubmit && s.submitDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit || saving}
            activeOpacity={0.8}
          >
            {saving
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.submitText}>Chiudi controllo</Text>}
          </TouchableOpacity>

        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

function Card({ children }) {
  return <View style={s.card}>{children}</View>;
}
function Chip({ children }) {
  return <View style={s.chip}><Text style={s.chipText}>{children}</Text></View>;
}

const s = StyleSheet.create({
  container:            { flex: 1, backgroundColor: '#f4f4f4' },
  header:               { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 52, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
  back:                 { fontSize: 14, color: '#185FA5' },
  headerTitle:          { fontSize: 16, fontWeight: '600', color: '#111', flex: 1 },
  content:              { padding: 14, gap: 10, paddingBottom: 40 },
  metaRow:              { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip:                 { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: '#eee', borderRadius: 20 },
  chipText:             { fontSize: 12, color: '#555' },
  card:                 { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e8e8e8' },
  fieldLabel:           { fontSize: 13, color: '#666', marginBottom: 10 },
  tempRow:              { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tempInput:            { width: 100, padding: 10, fontSize: 22, fontWeight: '700', borderWidth: 0.5, borderColor: '#ccc', borderRadius: 8, textAlign: 'center', backgroundColor: '#fff', color: '#111' },
  tempOk:               { borderColor: '#639922', backgroundColor: '#EAF3DE' },
  tempErr:              { borderColor: '#E24B4A', backgroundColor: '#FCEBEB' },
  tempUnit:             { fontSize: 16, color: '#666' },
  tempHint:             { fontSize: 12, marginTop: 8 },
  ynRow:                { flexDirection: 'row', gap: 8 },
  ynBtn:                { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 0.5, borderColor: '#ddd', alignItems: 'center', backgroundColor: '#fff' },
  ynYes:                { backgroundColor: '#EAF3DE', borderColor: '#639922' },
  ynNo:                 { backgroundColor: '#FCEBEB', borderColor: '#E24B4A' },
  ynText:               { fontSize: 15, fontWeight: '500', color: '#333' },
  ynYesText:            { color: '#3B6D11' },
  ynNoText:             { color: '#A32D2D' },
  anomalyBox:           { backgroundColor: '#FCEBEB', borderWidth: 0.5, borderColor: '#F09595', borderRadius: 12, padding: 14 },
  anomalyTitle:         { fontSize: 13, fontWeight: '700', color: '#A32D2D', marginBottom: 12 },
  anomalyLabel:         { fontSize: 12, color: '#A32D2D', marginBottom: 8 },
  anomalyOption:        { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 0.5, borderColor: '#F09595', backgroundColor: '#fff', marginBottom: 6 },
  anomalyOptionActive:  { backgroundColor: '#A32D2D', borderColor: '#A32D2D' },
  anomalyOptionText:    { fontSize: 13, color: '#A32D2D' },
  anomalyOptionTextActive: { color: '#fff', fontWeight: '600' },
  signBox:              { alignItems: 'center' },
  signName:             { fontSize: 14, fontWeight: '600', color: '#111' },
  signSub:              { fontSize: 11, color: '#888', marginTop: 3 },
  submitBtn:            { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center' },
  submitDisabled:       { backgroundColor: '#ccc' },
  submitText:           { color: '#fff', fontSize: 16, fontWeight: '600' },
});