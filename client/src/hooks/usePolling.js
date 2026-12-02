// Načtení dat a jejich pravidelné obnovování (polling).
// Když je karta prohlížeče skrytá, dotazy se pozastaví; po návratu se data hned obnoví.
//
//   const { data, error, loading, reload } = usePolling(() => api.get("room/list"), 10000);
//   // intervalMs = 0 → načte jen jednou (reload() pro ruční obnovení, např. po uložení)
import { useCallback, useEffect, useRef, useState } from "react";

export default function usePolling(load, intervalMs = 0, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const loadRef = useRef(load);
  loadRef.current = load;
  const running = useRef(false);

  const reload = useCallback(async () => {
    if (running.current) return; // další dotaz až po dokončení předchozího
    running.current = true;
    try {
      const data = await loadRef.current();
      setState({ data, error: null, loading: false });
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }));
    } finally {
      running.current = false;
    }
  }, []);

  useEffect(() => {
    setState({ data: null, error: null, loading: true });
    reload();
    if (!intervalMs) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") reload();
    }, intervalMs);
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, reload, ...deps]);

  return { ...state, reload };
}
