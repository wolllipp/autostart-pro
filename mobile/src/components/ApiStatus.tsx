import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { fetchApiStatus, ApiState } from '../api';
import { Colors } from '../theme';
import { ThemedText as Text } from './ThemedText';

export function ApiStatus() {
  const [state, setState] = useState<ApiState>('loading');
  const refresh = useCallback(async () => {
    setState('loading');
    try { setState(await fetchApiStatus() ? 'online' : 'error'); }
    catch { setState('error'); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  return <Pressable onPress={() => { if (state !== 'loading') void refresh(); }} accessibilityRole="button" accessibilityLabel={state === 'error' ? 'API недоступен. Повторить проверку' : 'Состояние API'} style={styles.pill}>
    {state === 'loading' ? <ActivityIndicator size="small" color={Colors.accentDeep} /> : <View style={[styles.dot, state === 'online' ? styles.ok : styles.fail]} />}
    <Text style={styles.label}>{state === 'loading' ? 'Проверяем связь…' : state === 'online' ? 'Система онлайн' : 'Нет связи · повторить'}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({ pill: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 }, dot: { width: 8, height: 8, borderRadius: 4 }, ok: { backgroundColor: Colors.green }, fail: { backgroundColor: Colors.danger }, label: { color: Colors.muted, fontSize: 11, fontWeight: '700' } });
