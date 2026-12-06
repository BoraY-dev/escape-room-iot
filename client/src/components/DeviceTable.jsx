// Tabulka zařízení místnosti (frontend.md → DeviceTable): název, hwId, typ, online, poslední kontakt
// a hodnota. Provozovatel zařízení přejmenuje přímo v řádku (device/update).
//   <DeviceTable devices={itemList} canEdit={isOperator} saving={rename.running} onRename={async (id, name) => …} />
// onRename vrací true při úspěchu – jinak editace zůstane otevřená (chybu zobrazí rodič).
import { useState } from "react";
import { DEVICE_TYPE_LABELS, formatAgo, formatDateTime, formatLastValue } from "../utils/format.js";
import StatusBadge from "./StatusBadge.jsx";

export default function DeviceTable({ devices = [], canEdit = false, saving = false, onRename }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");

  function startEdit(device) {
    setEditingId(device.id);
    setDraft(device.name);
  }

  async function save(device) {
    const name = draft.trim();
    if (!name || saving) return;
    if (name === device.name) return setEditingId(null);
    if (await onRename(device.id, name)) setEditingId(null);
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Název</th>
            <th>hwId</th>
            <th>Typ</th>
            <th>Stav</th>
            <th>Poslední kontakt</th>
            <th>Poslední hodnota</th>
            {canEdit && <th aria-label="Akce" />}
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => (
            <tr key={d.id}>
              <td>
                {editingId === d.id ? (
                  <form className="inline-edit" onSubmit={(e) => { e.preventDefault(); save(d); }}>
                    <input
                      value={draft} maxLength={100} autoFocus aria-label="Nový název zařízení"
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Escape" && setEditingId(null)}
                    />
                    <button type="submit" className="primary" disabled={!draft.trim() || saving}>Uložit</button>
                    <button type="button" onClick={() => setEditingId(null)} disabled={saving}>Zrušit</button>
                  </form>
                ) : d.name}
              </td>
              <td><code>{d.hwId}</code></td>
              <td>{DEVICE_TYPE_LABELS[d.type] ?? d.type}</td>
              <td><StatusBadge status={d.online ? "online" : "offline"} /></td>
              <td title={d.lastSeenAt ? formatDateTime(d.lastSeenAt) : undefined}>{formatAgo(d.lastSeenAt)}</td>
              <td>{formatLastValue(d.lastValue)}</td>
              {canEdit && (
                <td>
                  {editingId !== d.id && <button className="link" onClick={() => startEdit(d)}>Přejmenovat</button>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
