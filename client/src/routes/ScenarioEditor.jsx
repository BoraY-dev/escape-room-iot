// Routa ScenarioEditor (/rooms/:roomId/scenario) – nastavení hry a hádanky s pravidly (frontend.md → ScenarioEditor).
// scenario/get a device/list se načtou jednou a po každé změně znovu; room/get à 10 s kvůli stavu hry.
// GameMasters jen čtou; během hry (running / paused) jsou úpravy zablokované (backend vrací gameInProgress).
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.jsx";
import usePolling from "../hooks/usePolling.js";
import useAction from "../hooks/useAction.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ScenarioSettings from "../components/ScenarioSettings.jsx";
import PuzzleCard from "../components/PuzzleCard.jsx";
import PuzzleEditor from "../components/PuzzleEditor.jsx";
import { PUZZLE_LIMIT } from "../utils/rules.js";

const GAME_IN_PROGRESS = ["running", "paused"];

export default function ScenarioEditor() {
  const { roomId } = useParams();
  const { isOperator } = useAuth();

  const room = usePolling(() => api.get("room/get", { id: roomId }), 10_000, [roomId]);
  const scenario = usePolling(() => api.get("scenario/get", { roomId }), 0, [roomId]);
  const devices = usePolling(() => api.get("device/list", { roomId }), 0, [roomId]);
  const saveSettings = useAction((dtoIn) => api.post("scenario/update", { roomId, ...dtoIn }));
  const savePuzzle = useAction((id, dtoIn) => api.post(id ? "puzzle/update" : "puzzle/create", id ? { id, ...dtoIn } : { roomId, ...dtoIn }));
  const remove = useAction((id) => api.post("puzzle/delete", { id }));
  const [editing, setEditing] = useState(null); // null = zavřeno, { puzzle: null } = nová, { puzzle } = úprava
  const [deleting, setDeleting] = useState(null);

  const deviceList = useMemo(() => devices.data?.itemList ?? [], [devices.data]);
  const devicesById = useMemo(() => Object.fromEntries(deviceList.map((d) => [d.id, d])), [deviceList]);

  // neexistující, cizí nebo neplatné id místnosti
  const notFound = room.error?.has("roomDoesNotExist") || room.error?.has("invalidDtoIn");
  if (notFound) {
    return (
      <AppLayout title="Místnost nenalezena" breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: "Nenalezeno" }]}>
        <p>Místnost neexistuje nebo nepatří vaší provozovně.</p>
        <Link to="/">Zpět na přehled místností</Link>
      </AppLayout>
    );
  }

  const data = scenario.data;
  const puzzles = data?.puzzleList ?? [];
  const gameInProgress = GAME_IN_PROGRESS.includes(room.data?.currentGameState);
  const readOnly = !isOperator;
  const locked = readOnly || gameInProgress;

  async function handleSettings(dtoIn) {
    if (await saveSettings.run(dtoIn)) scenario.reload();
  }

  async function handlePuzzle(dtoIn) {
    if (await savePuzzle.run(editing.puzzle?.id, dtoIn)) {
      setEditing(null);
      scenario.reload();
    }
  }

  async function handleDelete() {
    const id = deleting.id;
    setDeleting(null);
    if (await remove.run(id)) scenario.reload();
  }

  function openEditor(puzzle) {
    savePuzzle.clear();
    devices.reload(); // gateway mohla mezitím nahlásit nová zařízení
    setEditing({ puzzle });
  }

  return (
    <AppLayout
      title="Scénář"
      breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: room.data?.name ?? "…", to: `/rooms/${roomId}` }, { label: "Scénář" }]}
      actions={isOperator && data && (
        <button
          className="primary" onClick={() => openEditor(null)} disabled={locked || puzzles.length >= PUZZLE_LIMIT}
          title={puzzles.length >= PUZZLE_LIMIT ? `Scénář má maximální počet hádanek (${PUZZLE_LIMIT}).` : undefined}
        >
          Přidat hádanku
        </button>
      )}
    >
      <ErrorMessage error={scenario.error ?? devices.error} />
      <ErrorMessage error={remove.error} onClose={remove.clear} />

      {gameInProgress && isOperator && <div className="alert alert-warning">Během hry nelze měnit scénář.</div>}
      {readOnly && <p className="muted">Scénář upravuje provozovatel, game master ho vidí jen pro čtení.</p>}

      {scenario.loading && <p className="muted">Načítám scénář…</p>}

      {data && devices.data && (
        <>
          <ScenarioSettings
            key={`${data.timeLimitMin}|${data.hintDeviceId}`} scenario={data}
            buttons={deviceList.filter((d) => d.type === "button")} readOnly={locked}
            saving={saveSettings.running} error={saveSettings.error} onSave={handleSettings}
          />

          <div className="section-head">
            <h2>Hádanky</h2>
            <span className="muted">{puzzles.length} / {PUZZLE_LIMIT}</span>
          </div>

          {puzzles.length === 0 && (
            <div className="card empty">
              <p><strong>Zatím žádná hádanka.</strong></p>
              <p className="muted">
                {deviceList.length === 0
                  ? "Místnost nemá zařízení – připojte gateway, aby bylo z čeho skládat pravidla."
                  : isOperator ? "Přidejte první hádanku tlačítkem Přidat hádanku." : "Hádanky přidává provozovatel."}
              </p>
            </div>
          )}

          {[...puzzles].sort((a, b) => a.order - b.order).map((p) => (
            <PuzzleCard
              key={p.id} puzzle={p} devicesById={devicesById} readOnly={readOnly} disabled={gameInProgress || remove.running}
              onEdit={() => openEditor(p)} onDelete={() => setDeleting(p)}
            />
          ))}
        </>
      )}

      <PuzzleEditor
        open={editing !== null} puzzle={editing?.puzzle ?? null} devices={deviceList}
        saving={savePuzzle.running} error={savePuzzle.error}
        onSave={handlePuzzle} onCancel={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Smazat hádanku?"
        message={`Hádanka „${deleting?.name}“ se odstraní ze scénáře. Odehrané hry si její název ponechají.`}
        confirmLabel="Smazat"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </AppLayout>
  );
}
