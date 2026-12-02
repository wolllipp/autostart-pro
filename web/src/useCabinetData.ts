import { useEffect, useState } from 'react';

export type Session = { token: string; onSessionEnded: () => void };

export function useCabinetData<T>(path: string, { token, onSessionEnded }: Session, externalRevision = 0) {
  const [data, setData] = useState<T>();
  const [pending, setPending] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  function reload() {
    setPending(true);
    setRevision(current => current + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setPending(true);
      setLoadError(false);
      try {
        const response = await fetch(path, {
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
          cache: 'no-store',
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) return onSessionEnded();
        if (!response.ok) throw new Error();
        const result: T | undefined = response.status === 204 ? undefined : await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [path, revision, token, onSessionEnded, externalRevision]);

  async function change(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    success: string, rejected: string, body?: object) {
    if (busy) return false;
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(url, {
        method,
        headers: { Authorization: 'Bearer ' + token, ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401) onSessionEnded();
      else if ([400, 404, 409, 422].includes(response.status)) setNotice(rejected);
      else if (!response.ok) throw new Error();
      else setNotice(success);
      reload();
      return response.ok;
    } catch {
      setNotice('Не удалось подтвердить действие. Обновите данные или повторите запрос.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { data, pending, loadError, busy, notice, clearNotice: () => setNotice(''), reload, change };
}
