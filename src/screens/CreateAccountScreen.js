// src/screens/CreateAccountScreen.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { createAccount } from '../services/auth';
import { useAuth } from '../hooks/useAuth';

export default function CreateAccountScreen({ navigation }) {
  const { profile } = useAuth();

  const [name, setName]             = useState('');
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [confirm, setConfirm]       = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [loading, setLoading]       = useState(false);

  async function handleCreate() {
    if (!name.trim() || !email.trim() || !password || !confirm) {
      Alert.alert('Attenzione', 'Compila tutti i campi.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Attenzione', 'La password deve essere di almeno 6 caratteri.');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Attenzione', 'Le password non coincidono.');
      return;
    }

    setLoading(true);
    try {
      await createAccount({
        email:    email.trim(),
        password,
        name:     name.trim(),
        sedeId:   profile.sedeId,
        sedeName: profile.sedeName,
      });
      Alert.alert(
        'Account creato',
        `L'operatore "${name.trim()}" può ora accedere con email e password impostata.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (e) {
      const msg = {
        'auth/email-already-in-use': 'Questa email è già registrata.',
        'auth/invalid-email':        'Formato email non valido.',
        'auth/weak-password':        'Password troppo debole (min. 6 caratteri).',
      }[e.code] ?? `Errore: ${e.code ?? e.message}`;
      Alert.alert('Errore', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Nuovo operatore</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.sedeName}>Sede: {profile?.sedeName}</Text>

        <Text style={s.label}>Nome e cognome</Text>
        <TextInput
          style={s.input}
          placeholder="Es. Mario Rossi"
          placeholderTextColor="#aaa"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          placeholder="email@esempio.it"
          placeholderTextColor="#aaa"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={s.label}>Password</Text>
        <View style={s.inputRow}>
          <TextInput
            style={s.inputFlex}
            placeholder="Minimo 6 caratteri"
            placeholderTextColor="#aaa"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPass}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity onPress={() => setShowPass(v => !v)} style={s.eye}>
            <Text style={s.eyeIcon}>{showPass ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.label}>Conferma password</Text>
        <TextInput
          style={s.input}
          placeholder="Ripeti la password"
          placeholderTextColor="#aaa"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry={!showPass}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TouchableOpacity
          style={[s.btn, loading && { opacity: 0.6 }]}
          onPress={handleCreate}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnText}>Crea account</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#f4f4f4' },
  header:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 52, paddingBottom: 14, backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#e0e0e0' },
  backBtn:    { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backIcon:   { fontSize: 20, color: '#185FA5' },
  headerTitle:{ fontSize: 17, fontWeight: '700', color: '#111' },
  content:    { padding: 20, gap: 6, paddingBottom: 40 },
  sedeName:   { fontSize: 13, color: '#888', marginBottom: 10 },
  label:      { fontSize: 12, fontWeight: '600', color: '#888', textTransform: 'uppercase', letterSpacing: 0.4, marginTop: 10, marginBottom: 4 },
  input:      { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 15, borderWidth: 0.5, borderColor: '#ddd', color: '#111' },
  inputRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd' },
  inputFlex:  { flex: 1, padding: 14, fontSize: 15, color: '#111' },
  eye:        { padding: 14 },
  eyeIcon:    { fontSize: 18 },
  btn:        { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 20 },
  btnText:    { color: '#fff', fontSize: 16, fontWeight: '600' },
});
