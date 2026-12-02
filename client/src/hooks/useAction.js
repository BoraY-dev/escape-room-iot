// Volání commandu, který něco mění (tlačítko, formulář): stav probíhá / chyba / varování.
//
//   const create = useAction((dtoIn) => api.post("room/create", dtoIn));
//   await create.run({ name });            // vrátí dtoOut, při chybě null (chyba je v create.error)
//   <button disabled={create.running}>…   <ErrorMessage error={create.error} onClose={create.clear} />
import { useCallback, useState } from "react";

export default function useAction(fn) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [warnings, setWarnings] = useState({});

  const run = useCallback(async (...args) => {
    setRunning(true);
    setError(null);
    try {
      const dtoOut = await fn(...args);
      setWarnings(dtoOut?.uuAppErrorMap ?? {});
      return dtoOut;
    } catch (e) {
      setError(e);
      return null;
    } finally {
      setRunning(false);
    }
  }, [fn]);

  const clear = useCallback(() => { setError(null); setWarnings({}); }, []);
  return { run, running, error, warnings, clear };
}
