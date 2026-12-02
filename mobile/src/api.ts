export type ApiState = 'loading' | 'online' | 'error';

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');

export async function fetchApiStatus(): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(`${apiBaseUrl}/api/v1/status`, { signal: controller.signal });
    if (!response.ok) throw new Error(`API responded with ${response.status}`);
    const result = await response.json() as { status?: string };
    return result.status === 'ok';
  } finally {
    clearTimeout(timeout);
  }
}

export type Profile = {
  displayName: string;
  email: string;
  role: 'STUDENT' | 'MANAGER' | 'ADMIN';
};

export async function authRequest(path: string, method: 'GET' | 'POST', body?: object, token?: string) {
  return accountRequest('auth/' + path, method, body, token);
}

export async function accountRequest(path: string, method: 'GET' | 'POST', body?: object, token?: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(`${apiBaseUrl}/api/v1/${path}`, {
      method,
      signal: controller.signal,
      body: body && JSON.stringify(body),
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token }),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}
