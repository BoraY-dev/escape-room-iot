// Nastavení scénáře (frontend.md → ScenarioSettings): časový limit 5–240 min a tlačítko, kterým hráči
// žádají o nápovědu (US16). Posílá jen změněné hodnoty (scenario/update).
//   <ScenarioSettings key={revision} scenario={…} buttons={tlačítka místnosti} readOnly={…} saving={…} error={…} onSave={…} />
// Rodič mění `key` po uložení – formulář pak začne z uložených hodnot.
import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

export default function ScenarioSettings({ scenario, buttons = [], readOnly = false, saving = false, error = null, onSave }) {
  const [timeLimitMin, setTimeLimitMin] = useState(String(scenario.timeLimitMin));
  const [hintDeviceId, setHintDeviceId] = useState(scenario.hintDeviceId ?? "");

  const limit = Number(timeLimitMin);
  const limitValid = Number.isInteger(limit) && limit >= 5 && limit <= 240;
  const changed = limit !== scenario.timeLimitMin || hintDeviceId !== (scenario.hintDeviceId ?? "");

  function handleSubmit(e) {
    e.preventDefault();
    if (readOnly || !limitValid || !changed || saving) return;
    const dtoIn = {};
    if (limit !== scenario.timeLimitMin) dtoIn.timeLimitMin = limit;
    // backend tlačítko jen nastaví (zrušit ho nejde), prázdný výběr se proto neposílá
    if (hintDeviceId && hintDeviceId !== scenario.hintDeviceId) dtoIn.hintDeviceId = hintDeviceId;
    onSave(dtoIn);
  }

  return (
    <form className="card section form" onSubmit={handleSubmit}>
      <div className="section-head">
        <h2>Nastavení hry</h2>
        <span className="muted">revize {scenario.revision}</span>
      </div>
      <div className="form-row">
        <label>
          Časový limit (min)
          <input
            type="number" min={5} max={240} step={1} value={timeLimitMin} disabled={readOnly} className="input-order"
            onChange={(e) => setTimeLimitMin(e.target.value)}
          />
        </label>
        <label className="grow">
          Tlačítko pro nápovědu
          <select
            value={hintDeviceId} disabled={readOnly || buttons.length === 0}
            title={buttons.length === 0 ? "Místnost nemá žádné tlačítko." : undefined}
            onChange={(e) => setHintDeviceId(e.target.value)}
          >
            {!scenario.hintDeviceId && <option value="">– bez nápovědy –</option>}
            {buttons.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      </div>
      {!limitValid && <p className="rule-problem">Časový limit musí být celé číslo 5–240 minut.</p>}
      <ErrorMessage error={error} />
      {!readOnly && (
        <div className="dialog-actions">
          <button type="submit" className="primary" disabled={!limitValid || !changed || saving}>{saving ? "Ukládám…" : "Uložit"}</button>
        </div>
      )}
    </form>
  );
}
