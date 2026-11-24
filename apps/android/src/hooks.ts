import { useEffect, useRef, useState } from 'react';

export function useTask() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true); setError('');
    try { await work(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No pudimos completar la acción.'); }
    finally { running.current = false; setBusy(false); }
  }
  return { busy, error, setError, run };
}

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined); setLoading(true); setError('');
    load(controller.signal)
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'No pudimos cargar los datos.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [load, attempt]);
  return { data, error, loading, reload: () => retry(a => a + 1) };
}
