// src/screens/LoginScreen.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { login } from '../services/auth';

export default function LoginScreen({ navigation }) {
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [showPass, setShowPass]   = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      Alert.alert('Attenzione', 'Inserisci email e password');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      const msg = {
        'auth/invalid-credential': 'Email o password non corretti.',
        'auth/wrong-password':     'Password non corretta.',
        'auth/user-not-found':     'Nessun account trovato con questa email.',
        'auth/user-disabled':      'Account disabilitato.',
        'auth/too-many-requests':  'Troppi tentativi. Riprova tra qualche minuto.',
        'auth/network-request-failed': 'Errore di rete. Controlla la connessione.',
      }[e.code] ?? `Errore: ${e.code ?? e.message}`;
      Alert.alert('Accesso negato', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={s.inner}>
        <Text style={s.logo}>✅</Text>
        <Text style={s.title}>HACCP App</Text>
        <Text style={s.sub}>Controllo qualità ristorante</Text>

        <TextInput
          style={s.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor="#aaa"
        />
        <View style={s.inputRow}>
          <TextInput
            style={s.inputFlex}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPass}
            autoCapitalize="none"
            autoCorrect={false}
            placeholderTextColor="#aaa"
          />
          <TouchableOpacity onPress={() => setShowPass(v => !v)} style={s.eye}>
            <Text style={s.eyeIcon}>{showPass ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={s.btn}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnText}>Accedi</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} activeOpacity={0.7}>
          <Text style={s.forgot}>Password dimenticata?</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f4f4' },
  inner:     { flex: 1, justifyContent: 'center', padding: 28, gap: 12 },
  logo:      { fontSize: 48, textAlign: 'center' },
  title:     { fontSize: 26, fontWeight: '700', color: '#111', textAlign: 'center' },
  sub:       { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 12 },
  input:     { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 15, borderWidth: 0.5, borderColor: '#ddd', color: '#111' },
  inputRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd' },
  inputFlex: { flex: 1, padding: 14, fontSize: 15, color: '#111' },
  eye:       { padding: 14 },
  eyeIcon:   { fontSize: 18 },
  btn:       { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8 },
  btnText:   { color: '#fff', fontSize: 16, fontWeight: '600' },
  forgot:    { color: '#185FA5', textAlign: 'center', fontSize: 14, marginTop: 4 },
});