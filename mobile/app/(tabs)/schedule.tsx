import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { ThemedText as Text } from '../../src/components/ThemedText';
import { Colors } from '../../src/theme';

const slots = [
  { id: 'slot-1', day: 'ПТ, 4 ДЕК', time: '17:30', duration: '60 мин', teacher: 'Андрей · Solaris' },
  { id: 'slot-2', day: 'СБ, 5 ДЕК', time: '10:00', duration: '60 мин', teacher: 'Мария · Polo' },
  { id: 'slot-3', day: 'ПН, 7 ДЕК', time: '18:15', duration: '90 мин', teacher: 'Андрей · Solaris' },
];

export default function ScheduleScreen() {
  return <Screen><Text style={styles.kicker}>УЧЁБА · КАТЕГОРИЯ B</Text><Text variant="display" style={styles.title}>Расписание</Text><Text style={styles.intro}>Выбери удобное время. Запись проходит в режиме демонстрации.</Text>
    <View style={styles.tabs}><Text style={styles.activeTab}>Доступные</Text><Text style={styles.inactiveTab}>Мои записи</Text></View>
    <View style={styles.banner}><Text style={styles.bannerTitle}>Слоты для практики</Text><Text style={styles.bannerBody}>Пятница · после 17:00</Text><Text style={styles.filter}>Фильтр ↘</Text></View>
    {slots.map((slot) => <View style={styles.slot} key={slot.id}><View style={styles.slotMeta}><Text style={styles.day}>{slot.day}</Text><Text style={styles.duration}>{slot.duration}</Text></View><Text style={styles.time}>{slot.time}</Text><Text style={styles.teacher}>{slot.teacher}</Text><Link href={`/booking/${slot.id}`} asChild><Pressable style={styles.bookButton}><Text style={styles.bookLabel}>Проверить и выбрать</Text><Text style={styles.arrow}>↗</Text></Pressable></Link></View>)}
    <Text style={styles.note}>В демонстрации запись не сохраняется и не резервирует место.</Text>
  </Screen>;
}

const styles = StyleSheet.create({ kicker: { fontSize: 9, fontWeight: '800', letterSpacing: 1.1, color: Colors.accentDeep, marginTop: 17 }, title: { fontSize: 28, letterSpacing: -1, fontWeight: '800', color: Colors.ink, marginTop: 8 }, intro: { fontSize: 12, lineHeight: 18, color: Colors.muted, marginTop: 9 }, tabs: { flexDirection: 'row', gap: 21, borderBottomWidth: 1, borderColor: Colors.line, marginTop: 26 }, activeTab: { fontSize: 11, fontWeight: '800', color: Colors.ink, paddingVertical: 12, borderBottomWidth: 2, borderColor: Colors.accent }, inactiveTab: { fontSize: 11, fontWeight: '700', color: Colors.muted, paddingVertical: 12 }, banner: { backgroundColor: Colors.pale, padding: 15, marginTop: 17 }, bannerTitle: { fontSize: 12, fontWeight: '800', color: Colors.ink }, bannerBody: { fontSize: 10, color: Colors.muted, marginTop: 5 }, filter: { position: 'absolute', right: 15, top: 20, fontSize: 10, fontWeight: '800', color: Colors.accentDeep }, slot: { backgroundColor: Colors.white, padding: 15, marginTop: 10, borderWidth: 1, borderColor: 'rgba(20,36,43,0.07)' }, slotMeta: { flexDirection: 'row', justifyContent: 'space-between' }, day: { fontSize: 9, letterSpacing: .8, fontWeight: '800', color: Colors.accentDeep }, duration: { fontSize: 9, color: Colors.muted }, time: { fontSize: 28, letterSpacing: -.7, fontWeight: '800', color: Colors.ink, marginTop: 10 }, teacher: { fontSize: 10, color: Colors.muted, marginTop: 3 }, bookButton: { marginTop: 14, borderTopWidth: 1, borderTopColor: Colors.line, paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, bookLabel: { fontSize: 10, fontWeight: '800', color: Colors.ink }, arrow: { fontSize: 16, color: Colors.accentDeep }, note: { fontSize: 9, color: Colors.muted, lineHeight: 14, marginTop: 15 } });
