import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { ThemedText as Text } from '../../src/components/ThemedText';
import { accountRequest, authRequest, type Profile } from '../../src/api';
import { Colors } from '../../src/theme';

const sessionKey = 'autostart.session.v1';

const roles = { STUDENT: 'Курсант', MANAGER: 'Менеджер', ADMIN: 'Администратор' };

export default function ProfileScreen() {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [session, setSession] = useState<{ token: string; profile: Profile }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [restoreStatus, setRestoreStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        if (await SecureStore.isAvailableAsync()) {
          const token = await SecureStore.getItemAsync(sessionKey);
          if (!active) return;
          if (token) {
            const response = await authRequest('me', 'GET', undefined, token);
            if (!active) return;
            if (response.status === 401) {
              await SecureStore.deleteItemAsync(sessionKey);
            } else {
              if (!response.ok) throw new Error();
              const profile: Profile = await response.json();
              if (active) setSession({ token, profile });
            }
          }
        }
        if (active) setRestoreStatus('ready');
      } catch {
        if (active) setRestoreStatus('error');
      }
    }

    void restore();
    return () => { active = false; };
  }, [restoreAttempt]);

  const studentToken = session?.profile.role === 'STUDENT' ? session.token : undefined;
  const [enrollmentMessage, setEnrollmentMessage] = useState('');

  useEffect(() => {
    if (!studentToken) return;
    let active = true;
    setEnrollmentMessage('Загружаем учебную карточку…');
    async function load() {
      try {
        const response = await accountRequest('student/enrollment', 'GET', undefined, studentToken);
        if (!response.ok) throw new Error();
        const card: { number: number; category: string } | null = response.status === 204 ? null : await response.json();
        if (active) setEnrollmentMessage(card
          ? `Учебная карточка № ${card.number} · категория ${card.category}`
          : 'Учебная карточка появится после зачисления.');
      } catch {
        if (active) setEnrollmentMessage('Не удалось загрузить учебную карточку.');
      }
    }
    void load();
    return () => { active = false; };
  }, [studentToken]);

  async function submit() {
    if (busy) return;
    setError('');
    if (!email.trim() || !password || (signup && (!displayName.trim() || password.length < 12))) {
      setError(signup ? 'Укажите имя, email и пароль от 12 символов.' : 'Укажите email и пароль.');
      return;
    }
    setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      if (signup) {
        const response = await authRequest('register', 'POST', { ...credentials, displayName: displayName.trim() });
        if (response.status === 409) {
          setError('Этот email уже зарегистрирован.');
          return;
        }
        if (!response.ok) {
          setError(response.status === 400 ? 'Проверьте email, имя и длину пароля.' : 'Регистрация временно недоступна.');
          return;
        }
        setSignup(false);
      }
      const response = await authRequest('login', 'POST', credentials);
      if (!response.ok) {
        setError(response.status === 401 ? 'Проверьте email и пароль.' : 'Вход временно недоступен. Проверьте данные и повторите попытку.');
        return;
      }
      const { accessToken } = await response.json();
      const profileResponse = await authRequest('me', 'GET', undefined, accessToken);
      if (!profileResponse.ok) throw new Error();
      const profile: Profile = await profileResponse.json();
      if (await SecureStore.isAvailableAsync()) {
        await SecureStore.setItemAsync(sessionKey, accessToken);
      }
      setSession({ token: accessToken, profile });
      setPassword('');
    } catch {
      setError('Не удалось загрузить профиль. Повторите попытку.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (!session || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await authRequest('logout', 'POST', undefined, session.token);
      if (!response.ok && response.status !== 401) throw new Error();
      if (await SecureStore.isAvailableAsync()) {
        await SecureStore.deleteItemAsync(sessionKey);
      }
      setSession(undefined);
    } catch {
      setError('Не удалось завершить сессию. Повторите попытку.');
    } finally {
      setBusy(false);
    }
  }

  if (restoreStatus !== 'ready') {
    return <Screen>
      <Text variant="display" style={styles.title}>Профиль</Text>
      {restoreStatus === 'loading' ? <Text style={styles.label}>Проверяем сессию…</Text> : <View style={styles.form}>
        <Text accessibilityRole="alert">Не удалось проверить сохранённую сессию.</Text>
        <Pressable accessibilityRole="button" style={styles.primary} onPress={() => {
          setRestoreStatus('loading');
          setRestoreAttempt(attempt => attempt + 1);
        }}>
          <Text style={styles.action}>Повторить</Text>
        </Pressable>
      </View>}
    </Screen>;
  }

  return <Screen>
    <Text variant="display" style={styles.title}>{session ? 'Профиль' : signup ? 'Регистрация' : 'Вход'}</Text>
    {session ? <View style={styles.form}>
      <Text style={styles.label}>{session.profile.displayName}</Text>
      <Text>{session.profile.email}</Text>
      <Text>{roles[session.profile.role]}</Text>
      {studentToken && <Text>{enrollmentMessage}</Text>}
      <Pressable accessibilityRole="button" style={styles.primary} onPress={logout} disabled={busy}><Text style={styles.action}>Выйти</Text></Pressable>
    </View> : <View style={styles.form}>
      {signup && <><Text style={styles.label}>Имя</Text><TextInput style={styles.input} accessibilityLabel="Имя" autoComplete="name" maxLength={120} value={displayName} onChangeText={setDisplayName} /></>}
      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} accessibilityLabel="Email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={254} value={email} onChangeText={setEmail} />
      <Text style={styles.label}>Пароль</Text>
      <TextInput key={String(signup)} style={styles.input} accessibilityLabel="Пароль" secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'} maxLength={72} value={password} onChangeText={setPassword} />
      <Pressable accessibilityRole="button" style={styles.primary} onPress={submit} disabled={busy}>
        <Text style={styles.action}>{busy ? 'Подождите…' : signup ? 'Создать аккаунт' : 'Войти'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.secondary} disabled={busy} onPress={() => { setSignup(!signup); setPassword(''); setError(''); }}>
        <Text style={styles.label}>{signup ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}</Text>
      </Pressable>
    </View>}
    {error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
  </Screen>;
}

const styles = StyleSheet.create({
  title: { fontSize: 28, color: Colors.ink, marginTop: 24 },
  form: { gap: 12, marginTop: 22 },
  label: { fontWeight: '700', color: Colors.ink },
  input: { minHeight: 48, borderWidth: 1, borderColor: Colors.accentDeep, backgroundColor: Colors.white, color: Colors.ink, paddingHorizontal: 12, fontSize: 16 },
  primary: { minHeight: 48, backgroundColor: Colors.accent, justifyContent: 'center', alignItems: 'center', padding: 10 },
  action: { color: '#000', fontWeight: '800' },
  secondary: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  error: { marginTop: 14, color: Colors.ink },
});
