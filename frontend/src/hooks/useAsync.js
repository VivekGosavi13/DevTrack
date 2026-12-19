import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Small data-loading hook: keeps { data, loading, error } in sync and ignores
 * responses from stale requests.
 */
export function useAsync(loader, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const run = useCallback(async () => {
    const id = requestId.current + 1;
    requestId.current = id;
    setLoading(true);
    setError(null);
    try {
      const result = await loader();
      if (requestId.current === id) setData(result);
      return result;
    } catch (err) {
      if (requestId.current === id) setError(err);
      return null;
    } finally {
      if (requestId.current === id) setLoading(false);
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (immediate) run();
  }, [run, immediate]);

  return { data, loading, error, reload: run, setData };
}
