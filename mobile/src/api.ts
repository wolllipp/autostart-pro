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
