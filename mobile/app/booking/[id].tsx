import { useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText as Text } from '../../src/components/ThemedText';
import { Colors } from '../../src/theme';

const details: Record<string, { day: string; time: string; instructor: string; car: string }> = {
  'lesson-today': { day: 'Пятница, 4 декабря', time: '17:30 – 18:30', instructor: 'Андрей', car: 'Hyundai Solaris' },
  'slot-1': { day: 'Пятница, 4 декабря', time: '17:30 – 18:30', instructor: 'Андрей', car: 'Hyundai Solaris' },
  'slot-2': { day: 'Суббота, 5 декабря', time: '10:00 – 11:00', instructor: 'Мария', car: 'Volkswagen Polo' },
  'slot-3': { day: 'Понедельник, 7 декабря', time: '18:15 – 19:45', instructor: 'Андрей', car: 'Hyundai Solaris' },
};

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [confirmed, setConfirmed] = useState(false);
  const slot = details[id || ''] || details['slot-1'];
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.container}><Text style={styles.kicker}>{confirmed ? 'ДЕМО ЗАПИСЬ' : 'ПРОВЕРЬ ДЕТАЛИ'}</Text><Text variant="display" style={styles.title}>{confirmed ? 'Готово!' : 'Занятие по вождению'}</Text><Text style={styles.copy}>{confirmed ? 'Так выглядело бы подтверждение записи. В текущей версии ничего не отправлено и слот не зарезервирован.' : 'Убедись, что время и место тебе подходят.'}</Text>
    <View style={styles.card}><Text style={styles.label}>ДАТА И ВРЕМЯ</Text><Text style={styles.value}>{slot.day}</Text><Text style={styles.value}>{slot.time}</Text><View style={styles.divider} /><Text style={styles.label}>ИНСТРУКТОР И АВТО</Text><Text style={styles.value}>{slot.instructor}</Text><Text style={styles.value}>{slot.car} · Категория B</Text></View>
    <View style={styles.demoBox}><Text style={styles.demoTitle}>Демонстрационный сценарий</Text><Text style={styles.demoText}>API пока не поддерживает расписание и бронирование. Кнопка покажет пример подтверждения на этом устройстве.</Text></View>
    <Pressable style={styles.primary} onPress={() => confirmed ? router.back() : setConfirmed(true)}><Text style={styles.primaryText}>{confirmed ? 'Вернуться к расписанию' : 'Показать подтверждение'}</Text><Text style={styles.arrow}>↗</Text></Pressable>
    {!confirmed && <Pressable style={styles.cancel} onPress={() => router.back()}><Text style={styles.cancelText}>Вернуться без записи</Text></Pressable>}
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: Colors.bg }, container: { flexGrow: 1, padding: 22, paddingBottom: 32, backgroundColor: Colors.bg }, kicker: { marginTop: 14, fontSize: 9, fontWeight: '800', letterSpacing: 1.1, color: Colors.accentDeep }, title: { marginTop: 10, fontSize: 25, fontWeight: '800', letterSpacing: -.7, color: Colors.ink }, copy: { marginTop: 8, fontSize: 12, lineHeight: 18, color: Colors.muted }, card: { marginTop: 26, padding: 18, backgroundColor: Colors.white }, label: { fontSize: 9, fontWeight: '800', letterSpacing: 1, color: Colors.accentDeep, marginBottom: 8 }, value: { fontSize: 13, fontWeight: '700', lineHeight: 21, color: Colors.ink }, divider: { height: 1, backgroundColor: Colors.line, marginVertical: 15 }, demoBox: { backgroundColor: Colors.pale, padding: 15, marginTop: 12 }, demoTitle: { fontSize: 11, fontWeight: '800', color: Colors.ink }, demoText: { fontSize: 10, lineHeight: 16, color: Colors.muted, marginTop: 5 }, primary: { marginTop: 22, minHeight: 50, backgroundColor: Colors.accent, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, primaryText: { fontSize: 11, fontWeight: '800', color: '#000' }, arrow: { fontSize: 18, color: '#000' }, cancel: { paddingVertical: 16, alignItems: 'center' }, cancelText: { fontSize: 10, fontWeight: '700', color: Colors.muted } });
