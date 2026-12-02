// Potvrzení nevratné akce (smazání, ukončení hry), volitelně s důvodem (game/stop reason).
//   <ConfirmDialog open={open} title="Smazat místnost?" message="…" onConfirm={…} onCancel={…} />
import { useEffect, useState } from "react";

export default function ConfirmDialog({ open, title, message, confirmLabel = "Potvrdit", withReason = false, danger = true, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  useEffect(() => { if (open) setReason(""); }, [open]);
  if (!open) return null;
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {message && <p>{message}</p>}
        {withReason && (
          <label>
            Důvod (nepovinný)
            <textarea value={reason} maxLength={500} rows={3} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        <div className="dialog-actions">
          <button onClick={onCancel}>Zrušit</button>
          <button className={danger ? "danger" : "primary"} onClick={() => onConfirm(withReason ? reason : undefined)}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
