// Routa RoomDetail (/rooms/:roomId) – místnost, gateway, zařízení (frontend.md → RoomDetail).
// room/get i device/list à 10 s (stav gateway se mění registrací a heartbeatem). Úpravy jen Operators.
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import usePolling from "../hooks/usePolling.js";
import useAction from "../hooks/useAction.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import RoomForm from "../components/RoomForm.jsx";
import GatewayPanel from "../components/GatewayPanel.jsx";
import DeviceTable from "../components/DeviceTable.jsx";

const GAME_IN_PROGRESS = ["running", "paused"];

export default function RoomDetail() {
  const { roomId } = useParams();
  const { isOperator } = useAuth();
  const navigate = useNavigate();

  const room = usePolling(() => api.get("room/get", { id: roomId }), 10_000, [roomId]);
  const devices = usePolling(() => api.get("device/list", { roomId }), 10_000, [roomId]);
  const update = useAction((dtoIn) => api.post("room/update", { id: roomId, ...dtoIn }));
  const remove = useAction(() => api.post("room/delete", { id: roomId }));
  const rename = useAction((id, name) => api.post("device/update", { id, name }));
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // neexistující, cizí nebo neplatné id místnosti
  const notFound = room.error?.has("roomDoesNotExist") || room.error?.has("invalidDtoIn");
  if (notFound) {
    return (
      <AppLayout title="Místnost nenalezena" breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: "Nenalezeno" }]}>
        <p>Místnost neexistuje nebo nepatří vaší provozovně.</p>
      </AppLayout>
    );
  }

  const data = room.data;
  const gameInProgress = GAME_IN_PROGRESS.includes(data?.currentGameState);
  const deleteBlockedReason = data?.gateway
    ? "Místnost má gateway – nejdřív ji smažte."
    : gameInProgress ? "V místnosti probíhá hra." : null;

  async function handleUpdate(dtoIn) {
    if (await update.run(dtoIn)) {
      setEditOpen(false);
      room.reload();
    }
  }

  async function handleDelete() {
    setConfirmDelete(false);
    if (await remove.run()) navigate("/", { replace: true });
  }

  async function handleRename(id, name) {
    const ok = Boolean(await rename.run(id, name));
    if (ok) devices.reload();
    return ok;
  }

  function reloadAll() {
    room.reload();
    devices.reload();
  }

  const deviceList = devices.data?.itemList ?? [];

  return (
    <AppLayout
      title={data?.name ?? "Místnost"}
      breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: data?.name ?? "…" }]}
      actions={isOperator && data && (
        <>
          <button onClick={() => setEditOpen(true)}>Upravit</button>
          <button
            className="danger" onClick={() => setConfirmDelete(true)}
            disabled={Boolean(deleteBlockedReason) || remove.running} title={deleteBlockedReason ?? undefined}
          >
            Smazat místnost
          </button>
        </>
      )}
    >
      <ErrorMessage error={room.error} />
      <ErrorMessage error={remove.error} onClose={remove.clear} />

      {room.loading && <p className="muted">Načítám místnost…</p>}

      {data && (
        <>
          <section className="card section">
            {data.description ? <p className="room-description">{data.description}</p> : <p className="muted">Bez popisu.</p>}
            <div className="tile-links">
              <Link state={{ fromRoomLink: true }} to={`/rooms/${roomId}/scenario`}>{isOperator ? "Upravit scénář" : "Scénář"}</Link>
              {data.gateway ? (
                <Link state={{ fromRoomLink: true }} to={`/rooms/${roomId}/game`}>Řízení hry</Link>
              ) : (
                <span className="link-disabled" aria-disabled="true" title="Místnost nemá gateway – hru nelze spustit.">Řízení hry</span>
              )}
            </div>
          </section>

          <GatewayPanel
            roomId={roomId} gateway={data.gateway} canEdit={isOperator} gameInProgress={gameInProgress} onChange={reloadAll}
          />

          <section className="card section">
            <div className="section-head">
              <h2>Zařízení</h2>
              {deviceList.length > 0 && (
                <span className="muted">{deviceList.filter((d) => d.online).length} / {deviceList.length} online</span>
              )}
            </div>
            <ErrorMessage error={devices.error} />
            <ErrorMessage error={rename.error} onClose={rename.clear} />
            {devices.data && deviceList.length === 0 && (
              <p className="muted">
                Zatím žádná zařízení. Připojte IoT Node k gateway a gateway zaregistrujte – zařízení se tu objeví
                sama po prvním hlášení gateway.
              </p>
            )}
            {deviceList.length > 0 && (
              <DeviceTable devices={deviceList} canEdit={isOperator} saving={rename.running} onRename={handleRename} />
            )}
          </section>
        </>
      )}

      <RoomForm
        open={editOpen} room={data} saving={update.running} error={update.error}
        onSave={handleUpdate} onCancel={() => { setEditOpen(false); update.clear(); }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Smazat místnost?"
        message={`Místnost „${data?.name}“ se smaže i se scénářem, zařízeními a historií her. Akci nelze vrátit.`}
        confirmLabel="Smazat"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </AppLayout>
  );
}
