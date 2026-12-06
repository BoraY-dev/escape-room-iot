// Řízení hry pro provozovatele i game mastera. Vlastník: Lukáš (fe-game).
import { useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import useAction from "../hooks/useAction.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import GameControlPanel from "../components/GameControlPanel.jsx";
import GameTimer from "../components/GameTimer.jsx";
import PuzzleStateList from "../components/PuzzleStateList.jsx";
import AlertList from "../components/AlertList.jsx";
import EventFeed from "../components/EventFeed.jsx";
import { eventCursor, formatTime, mergeEvents } from "../game/format.js";
import "./GameControl.css";

export default function GameControl() {
  const { roomId } = useParams();
  // Při přechodu mezi místnostmi nesdílet cursor, události ani rozpracované dialogy.
  return <GameControlRoom key={roomId} roomId={roomId} />;
}

function GameControlRoom({ roomId }) {
  const snapshot = useRef(null);
  const request = useRef(null);
  const commandLock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  function loadCurrent() {
    const pending = (async () => {
      const previous = snapshot.current;
      let live = await api.get("game/getCurrent", { roomId, eventsSince: previous?.cursor });
      // Reset z jiné karty vytvoří novou hru. Načíst její úvodní události bez starého cursoru.
      if (previous?.game?.id !== live.game?.id && previous?.cursor) live = await api.get("game/getCurrent", { roomId });
      const receivedAt = Date.now();
      const room = await api.get("room/get", { id: roomId });
      const sameGame = previous?.game?.id === live.game?.id;
      const next = {
        ...live, room, receivedAt,
        eventList: mergeEvents(sameGame ? previous?.eventList ?? [] : [], live.eventList),
        cursor: eventCursor(live.eventList, sameGame ? previous?.cursor : undefined),
      };
      snapshot.current = next;
      setUncertain(false);
      return next;
    })();
    request.current = pending;
    return pending;
  }
  const current = usePolling(loadCurrent, 2_000, []);
  const devices = usePolling(() => api.get("device/list", { roomId }), 10_000, []);
  const action = useAction((name, values) => api.post(`game/${name}`, { roomId, ...values }));
  const game = current.data?.game;
  const disabled = busy || uncertain || current.loading || !!current.error;

  async function command(name, values = {}) {
    if (commandLock.current || disabled) return;
    commandLock.current = true;
    setBusy(true);
    try {
      const result = await action.run(name, values);
      if (!result) setUncertain(true); // výsledek neúspěšného přenosu může být neznámý
      // Nechat doběhnout případný starší polling a teprve poté načíst stav po akci.
      await request.current?.catch(() => {});
      await current.reload();
    } finally {
      commandLock.current = false;
      setBusy(false);
    }
  }
  const room = current.data?.room;
  const devicesById = Object.fromEntries((devices.data?.itemList ?? []).map((device) => [device.id, device]));
  const puzzlesById = Object.fromEntries((game?.puzzleStateList ?? []).map((puzzle) => [puzzle.puzzleId, puzzle]));
  const disconnected = current.error && (current.error.status === 0 || current.error.status >= 500);
  return (
    <AppLayout title="Řízení hry" breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: room?.name ?? "Místnost", to: `/rooms/${roomId}` }, { label: "Řízení hry" }]}>
      <div className="game-control">
        <ErrorMessage error={current.error} />
        {disconnected && <div className="alert alert-warning" role="status"><div>
          <strong>Spojení se serverem přerušeno — údaje nemusí být aktuální.</strong>
          {current.data && <div>Poslední úspěšná aktualizace: {formatTime(current.data.receivedAt)}. Čas je orientační.</div>}
          <div>Spojení se automaticky obnovuje. Ovládání je do načtení aktuálních údajů zablokované.</div>
        </div></div>}
        {current.loading && <p role="status">Načítám stav hry…</p>}
        {current.data && <>
          <GameControlPanel game={game} gatewayOnline={!!room?.gateway?.online} disabled={disabled} onCommand={command} />
          <ErrorMessage error={action.error} warnings={action.warnings} onClose={action.clear} />
          {busy && <p role="status">Provádím akci a obnovuji stav hry…</p>}
          {!game ? <p className="card">Připravte místnost tlačítkem Reset.</p> : <>
            <GameTimer game={game} receivedAt={current.data.receivedAt} stale={!!current.error || uncertain} />
            <AlertList key={`alerts-${game.id}`} alertList={current.data.alertList} devicesById={devicesById} />
            <PuzzleStateList key={`puzzles-${game.id}`} puzzleStateList={game.puzzleStateList} gameState={game.state} disabled={disabled}
              onSolve={(puzzleId, runActions) => command("solvePuzzle", { puzzleId, runActions })}
              onUnsolve={(puzzleId) => command("unsolvePuzzle", { puzzleId })} />
          </>}
          <EventFeed eventList={current.data.eventList} puzzlesById={puzzlesById} />
        </>}
        <ErrorMessage error={devices.error} />
      </div>
    </AppLayout>
  );
}
