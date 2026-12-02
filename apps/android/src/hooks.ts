import { useEffect, useRef, useState } from 'react';

export function useTask() {
  const running = useRef(false), mounted = useRef(true);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function run(work: () => Promise<void>) {
    if (running.current || !mounted.current) return;
    running.current = true; setBusy(true); setError('');
    try { await work(); }
    catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'No pudimos completar la acción.'); }
    finally { running.current = false; if (mounted.current) setBusy(false); }
  }
  return { busy, error, setError, run };
}
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error: string; loading: boolean; refreshing: boolean }>({ error: '', loading: true, refreshing: false });
  const [attempt, retry] = useState(0);
  const previous = useRef<typeof load | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const sameResource = previous.current === load; previous.current = load;
    setState(current => ({ ...(sameResource && current.data !== undefined ? { data: current.data } : {}),
      error: '', loading: !sameResource || current.data === undefined, refreshing: sameResource && current.data !== undefined }));
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ data, error: '', loading: false, refreshing: false });
    }).catch(e => {
      if (!controller.signal.aborted) setState(current => ({ ...current, error: e instanceof Error ? e.message : 'No pudimos cargar los datos.', loading: false, refreshing: false }));
    });
    return () => controller.abort();
  }, [load, attempt]);
  return { ...state, reload: () => retry(value => value + 1) };
}
