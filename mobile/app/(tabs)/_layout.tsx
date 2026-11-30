import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Colors } from '../../src/theme';

function TabGlyph({ name, color }: { name: string; color: string }) {
  if (name === 'schedule') return <View style={[styles.calendar, { borderColor: color }]}><View style={[styles.calendarTop, { backgroundColor: color }]} /><View style={styles.calendarDots}><View style={{ backgroundColor: color }} /><View style={{ backgroundColor: color }} /><View style={{ backgroundColor: color }} /><View style={{ backgroundColor: color }} /></View></View>;
  if (name === 'progress') return <View style={styles.bars}><View style={[styles.bar, { height: 8, backgroundColor: color }]} /><View style={[styles.bar, { height: 14, backgroundColor: color }]} /><View style={[styles.bar, { height: 19, backgroundColor: color }]} /></View>;
  if (name === 'profile') return <View style={styles.profile}><View style={[styles.head, { borderColor: color }]} /><View style={[styles.shoulders, { borderColor: color }]} /></View>;
  return <View style={styles.home}><View style={[styles.roof, { borderColor: color }]} /><View style={[styles.house, { borderColor: color }]} /><View style={[styles.door, { backgroundColor: color }]} /></View>;
}

export default function TabsLayout() {
  return <Tabs screenOptions={({ route }) => ({
    headerShown: false, tabBarActiveTintColor: Colors.accentDeep, tabBarInactiveTintColor: Colors.muted,
    tabBarStyle: { height: 68, paddingTop: 8, paddingBottom: 9, backgroundColor: '#F8FFFF', borderTopColor: Colors.line },
    tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
    tabBarIcon: ({ color }) => <TabGlyph name={route.name} color={String(color || Colors.muted)} />,
  })}>
    <Tabs.Screen name="index" options={{ title: 'Главная' }} />
    <Tabs.Screen name="schedule" options={{ title: 'Расписание' }} />
    <Tabs.Screen name="progress" options={{ title: 'Прогресс' }} />
    <Tabs.Screen name="profile" options={{ title: 'Профиль' }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  home: { width: 20, height: 20, alignItems: 'center', justifyContent: 'flex-end' },
  roof: { width: 12, height: 12, borderLeftWidth: 1.7, borderTopWidth: 1.7, transform: [{ rotate: '45deg' }], position: 'absolute', top: 0 },
  house: { width: 16, height: 13, borderWidth: 1.7, borderTopWidth: 0, borderRadius: 2, alignItems: 'center', justifyContent: 'flex-end' },
  door: { width: 4, height: 7 },
  calendar: { width: 19, height: 19, borderWidth: 1.7, borderRadius: 3, overflow: 'hidden' },
  calendarTop: { height: 4, width: '100%' },
  calendarDots: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, padding: 3 },
  bars: { width: 20, height: 20, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  bar: { width: 4, borderRadius: 2 },
  profile: { width: 21, height: 21, alignItems: 'center', justifyContent: 'flex-end', gap: 1 },
  head: { width: 8, height: 8, borderWidth: 1.7, borderRadius: 4 },
  shoulders: { width: 16, height: 9, borderWidth: 1.7, borderBottomWidth: 0, borderTopLeftRadius: 9, borderTopRightRadius: 9 },
});
