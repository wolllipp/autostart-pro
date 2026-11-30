import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { ThemedText as Text } from '../../src/components/ThemedText';
import { authRequest, type Profile } from '../../src/api';
import { Colors } from '../../src/theme';

const roles = { STUDENT: 'Курсант', MANAGER: 'Менеджер', ADMIN: 'Администратор' };

export default function ProfileScreen() {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [session, setSession] = useState<{ token: string; profile: Profile }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
      setSession({ token: accessToken, profile: await profileResponse.json() });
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
      setSession(undefined);
    } catch {
      setError('Не удалось завершить сессию. Повторите попытку.');
    } finally {
      setBusy(false);
    }
  }

  return <Screen>
    <Text variant="display" style={styles.title}>{session ? 'Профиль' : signup ? 'Регистрация' : 'Вход'}</Text>
    {session ? <View style={styles.form}>
      <Text style={styles.label}>{session.profile.displayName}</Text>
      <Text>{session.profile.email}</Text>
      <Text>{roles[session.profile.role]}</Text>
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
