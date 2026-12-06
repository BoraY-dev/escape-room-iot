// Gateway místnosti (frontend.md → GatewayPanel): stav, poslední kontakt; provozovatel ji založí
// (gateway/create → registrační kód se zobrazí jen jednou) nebo smaže (gateway/delete).
//   <GatewayPanel roomId={…} gateway={room.gateway} canEdit={isOperator} gameInProgress={…} onChange={room.reload} />
import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import useAction from "../hooks/useAction.js";
import { formatAgo, formatDateTime } from "../utils/format.js";
import StatusBadge from "./StatusBadge.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import ErrorMessage from "./ErrorMessage.jsx";

// Dialog s názvem nové gateway (gateway/create vyžaduje name 1–100)
function CreateGatewayDialog({ open, saving, error, onSave, onCancel }) {
  const [name, setName] = useState("");
  useEffect(() => { if (open) setName("Gateway"); }, [open]);
  if (!open) return null;
  const trimmed = name.trim();
  return (
    <div className="dialog-backdrop">
      <form
        className="dialog form" role="dialog" aria-modal="true" aria-labelledby="gateway-create-title"
        onSubmit={(e) => { e.preventDefault(); if (trimmed && !saving) onSave(trimmed); }}
      >
        <h2 id="gateway-create-title">Vytvořit gateway</h2>
        <label>
          Název gateway
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <p className="muted">Po vytvoření dostanete registrační kód, který zadáte do gateway (Raspberry Pi s Node-RED).</p>
        <ErrorMessage error={error} />
        <div className="dialog-actions">
          <button type="button" onClick={onCancel} disabled={saving}>Zrušit</button>
          <button type="submit" className="primary" disabled={!trimmed || saving}>{saving ? "Vytvářím…" : "Vytvořit"}</button>
        </div>
      </form>
    </div>
  );
}

// Registrační kód – backend ukládá jen jeho hash, po zavření dialogu ho nelze znovu zobrazit
function RegistrationCodeDialog({ created, onClose }) {
  const [copied, setCopied] = useState(null); // null / "ok" / "failed"
  if (!created) return null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(created.registrationCode);
      setCopied("ok");
    } catch {
      setCopied("failed"); // např. prohlížeč nepovolil schránku – kód jde označit ručně
    }
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="gateway-code-title">
        <h2 id="gateway-code-title">Registrační kód gateway</h2>
        <p>Zadejte kód do gateway „{created.name}“. Platí do <strong>{formatDateTime(created.registrationCodeExpiresAt)}</strong> (24 h).</p>
        <code className="code-box">{created.registrationCode}</code>
        <div className="alert alert-warning">
          Kód se zobrazí jen teď. Po zavření dialogu ho už nezískáte – gateway byste museli smazat a vytvořit znovu.
        </div>
        {copied === "ok" && <p className="muted">Zkopírováno do schránky.</p>}
        {copied === "failed" && <p className="muted">Kopírování se nepovedlo, označte kód a zkopírujte ho ručně.</p>}
        <div className="dialog-actions">
          <button onClick={copy}>Kopírovat</button>
          <button className="primary" onClick={onClose}>Hotovo</button>
        </div>
      </div>
    </div>
  );
}

export default function GatewayPanel({ roomId, gateway = null, canEdit = false, gameInProgress = false, onChange }) {
  const create = useAction((name) => api.post("gateway/create", { roomId, name }));
  const remove = useAction((id) => api.post("gateway/delete", { id }));
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState(null); // dtoOut gateway/create s registračním kódem
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleCreate(name) {
    const dtoOut = await create.run(name);
    if (!dtoOut) return;
    setCreateOpen(false);
    setCreated(dtoOut);
    onChange?.();
  }

  async function handleDelete() {
    setConfirmDelete(false);
    if (await remove.run(gateway.id)) onChange?.();
  }

  return (
    <section className="card section">
      <div className="section-head">
        <h2>Gateway</h2>
        {canEdit && !gateway && <button className="primary" onClick={() => setCreateOpen(true)}>Vytvořit gateway</button>}
        {canEdit && gateway && (
          <button
            className="danger" onClick={() => setConfirmDelete(true)} disabled={gameInProgress || remove.running}
            title={gameInProgress ? "Během hry nelze gateway smazat." : undefined}
          >
            Smazat gateway
          </button>
        )}
      </div>

      <ErrorMessage error={remove.error} onClose={remove.clear} />

      {!gateway && (
        <p className="muted">
          Místnost zatím nemá gateway. {canEdit ? "Vytvořte ji a registrační kód zadejte do Raspberry Pi s Node-RED." : "Gateway zakládá provozovatel."}
        </p>
      )}

      {gateway && (
        <dl className="facts">
          <dt>Název</dt>
          <dd>{gateway.name}</dd>
          <dt>Stav</dt>
          <dd>
            {gateway.state === "pending" ? <StatusBadge status="pending" /> : <StatusBadge status={gateway.online ? "online" : "offline"} />}
          </dd>
          <dt>Poslední kontakt</dt>
          <dd title={gateway.lastSeenAt ? formatDateTime(gateway.lastSeenAt) : undefined}>{formatAgo(gateway.lastSeenAt)}</dd>
        </dl>
      )}

      {gateway?.state === "pending" && (
        <p className="muted">
          Gateway čeká na registraci kódem. {canEdit && "Pokud kód nemáte nebo vypršel, gateway smažte a vytvořte znovu."}
        </p>
      )}

      <CreateGatewayDialog
        open={createOpen} saving={create.running} error={create.error}
        onSave={handleCreate} onCancel={() => { setCreateOpen(false); create.clear(); }}
      />
      <RegistrationCodeDialog key={created?.id} created={created} onClose={() => setCreated(null)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Smazat gateway?"
        message={`Gateway „${gateway?.name}“ se odpojí od cloudu. Zařízení, scénář i historie her v místnosti zůstanou; novou gateway zaregistrujete novým kódem.`}
        confirmLabel="Smazat"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </section>
  );
}
