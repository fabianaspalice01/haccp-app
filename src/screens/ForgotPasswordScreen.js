// src/screens/ForgotPasswordScreen.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { resetPassword } from '../services/auth';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail]   = useState('');
  const [loading, setLoading] = useState(false);

  async function handleReset() {
    if (!email.trim()) {
      Alert.alert('Attenzione', 'Inserisci la tua email');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      Alert.alert(
        'Email inviata',
        'Controlla la tua casella di posta (anche la cartella spam) e segui le istruzioni per reimpostare la password.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (e) {
      const msg = {
        'auth/user-not-found':   'Nessun account trovato con questa email.',
        'auth/invalid-email':    'Formato email non valido.',
        'auth/too-many-requests':'Troppi tentativi. Riprova tra qualche minuto.',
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
      <View style={s.inner}>
        <Text style={s.logo}>🔑</Text>
        <Text style={s.title}>Recupera password</Text>
        <Text style={s.sub}>
          Inserisci la tua email: ti invieremo un link per reimpostare la password.
        </Text>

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

        <TouchableOpacity
          style={s.btn}
          onPress={handleReset}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.btnText}>Invia email di recupero</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Text style={s.back}>← Torna al login</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f4f4' },
  inner:     { flex: 1, justifyContent: 'center', padding: 28, gap: 14 },
  logo:      { fontSize: 48, textAlign: 'center' },
  title:     { fontSize: 24, fontWeight: '700', color: '#111', textAlign: 'center' },
  sub:       { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 20 },
  input:     { backgroundColor: '#fff', borderRadius: 10, padding: 14, fontSize: 15, borderWidth: 0.5, borderColor: '#ddd', color: '#111' },
  btn:       { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 4 },
  btnText:   { color: '#fff', fontSize: 16, fontWeight: '600' },
  back:      { color: '#185FA5', textAlign: 'center', fontSize: 14, marginTop: 4 },
});
