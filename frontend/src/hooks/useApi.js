import { useCallback, useEffect, useRef, useState } from 'react';

const SLOW_THRESHOLD_MS = 3000;

export function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [reloadIndex, setReloadIndex] = useState(0);
  const requestIdRef = useRef(0);

  const reload = useCallback(() => {
    setReloadIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    let active = true;

    const slowTimer = setTimeout(() => {
      if (active && requestId === requestIdRef.current) {
        setSlow(true);
      }
    }, SLOW_THRESHOLD_MS);

    async function run() {
      await Promise.resolve();
      if (!active || requestId !== requestIdRef.current) {
        return;
      }
      setLoading(true);
      setError(null);
      setSlow(false);

      try {
        const result = await fetcher(controller.signal);
        if (!active || requestId !== requestIdRef.current) {
          return;
        }
        setData(result);
      } catch (err) {
        if (
          !active ||
          requestId !== requestIdRef.current ||
          err?.name === 'AbortError'
        ) {
          return;
        }
        setError(err);
      } finally {
        clearTimeout(slowTimer);
        if (active && requestId === requestIdRef.current) {
          setLoading(false);
          setSlow(false);
        }
      }
    }

    run();

    return () => {
      active = false;
      clearTimeout(slowTimer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadIndex, ...deps]);

  return { data, error, loading, slow, reload };
}
