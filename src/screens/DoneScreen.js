// src/screens/DoneScreen.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

export default function DoneScreen({ navigation, route }) {
  const { taskTitle, isConform, operatorName, location } = route.params;

  return (
    <View style={s.container}>
      <View style={[s.iconWrap, { backgroundColor: isConform ? '#EAF3DE' : '#FCEBEB' }]}>
        <Text style={s.icon}>{isConform ? '✓' : '⚠'}</Text>
      </View>

      <Text style={s.title}>{taskTitle}</Text>
      <Text style={s.sub}>
        {isConform
          ? 'Registrazione salvata correttamente'
          : 'Anomalia registrata — il responsabile verrà notificato'}
      </Text>

      <View style={s.card}>
        <Row label="Operatore"  value={operatorName} />
        <Row label="Data / ora" value={format(new Date(), "EEE d MMM · HH:mm", { locale: it })} />
        <Row label="Sede"       value={location} />
        <Row
          label="Esito"
          value={isConform ? 'Conforme' : 'Non conforme'}
          valueColor={isConform ? '#3B6D11' : '#A32D2D'}
          last
        />
      </View>

      <TouchableOpacity style={s.btn} onPress={() => navigation.navigate('Main')} activeOpacity={0.8}>
        <Text style={s.btnText}>Torna al turno</Text>
      </TouchableOpacity>
    </View>
  );
}

function Row({ label, value, valueColor, last }) {
  return (
    <View style={[s.row, last && { borderBottomWidth: 0 }]}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={[s.rowValue, valueColor && { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f4f4', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  iconWrap:  { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  icon:      { fontSize: 36 },
  title:     { fontSize: 20, fontWeight: '700', color: '#111', textAlign: 'center' },
  sub:       { fontSize: 14, color: '#666', textAlign: 'center' },
  card:      { width: '100%', backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e0e0e0' },
  row:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  rowLabel:  { fontSize: 13, color: '#888' },
  rowValue:  { fontSize: 13, fontWeight: '500', color: '#111' },
  btn:       { backgroundColor: '#185FA5', borderRadius: 10, padding: 16, alignItems: 'center', width: '100%' },
  btnText:   { color: '#fff', fontSize: 16, fontWeight: '600' },
});