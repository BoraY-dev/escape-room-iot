// Dialog pro založení (room/create) a úpravu (room/update) místnosti (frontend.md → RoomForm).
//   <RoomForm open={open} room={null} saving={create.running} error={create.error} onSave={…} onCancel={…} />
// Limity polí jsou stejné jako validace backendu: název 1–100, popis 0–1000, časový limit 5–240 min.
import { useEffect, useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

const DEFAULT_TIME_LIMIT_MIN = 60;

export default function RoomForm({ room = null, open = false, saving = false, error = null, onSave, onCancel }) {
  const isNew = room === null;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimitMin, setTimeLimitMin] = useState(String(DEFAULT_TIME_LIMIT_MIN));

  // při otevření začít z aktuálních hodnot místnosti; jen podle `open` – room z pollingu je každých 10 s
  // nový objekt a rozepsaný formulář by se jinak přepsal
  useEffect(() => {
    if (!open) return;
    setName(room?.name ?? "");
    setDescription(room?.description ?? "");
    setTimeLimitMin(String(DEFAULT_TIME_LIMIT_MIN));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const trimmedName = name.trim();
  const limit = Number(timeLimitMin);
  const limitValid = !isNew || (Number.isInteger(limit) && limit >= 5 && limit <= 240);
  const valid = trimmedName.length >= 1 && trimmedName.length <= 100 && limitValid;

  function handleSubmit(e) {
    e.preventDefault();
    if (!valid || saving) return;
    const dtoIn = { name: trimmedName, description: description.trim() };
    if (isNew) dtoIn.timeLimitMin = limit;
    onSave(dtoIn);
  }

  return (
    <div className="dialog-backdrop">
      <form className="dialog form" role="dialog" aria-modal="true" aria-labelledby="room-form-title" onSubmit={handleSubmit}>
        <h2 id="room-form-title">{isNew ? "Nová místnost" : "Upravit místnost"}</h2>
        <label>
          Název
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoFocus required />
        </label>
        <label>
          Popis (nepovinný)
          <textarea value={description} maxLength={1000} rows={3} onChange={(e) => setDescription(e.target.value)} />
        </label>
        {isNew && (
          <label>
            Časový limit hry (min)
            <input type="number" min={5} max={240} step={1} value={timeLimitMin} onChange={(e) => setTimeLimitMin(e.target.value)} />
            <small className="muted">5–240 minut, později jde změnit v editoru scénáře.</small>
          </label>
        )}
        <ErrorMessage error={error} />
        <div className="dialog-actions">
          <button type="button" onClick={onCancel} disabled={saving}>Zrušit</button>
          <button type="submit" className="primary" disabled={!valid || saving}>{saving ? "Ukládám…" : "Uložit"}</button>
        </div>
      </form>
    </div>
  );
}
