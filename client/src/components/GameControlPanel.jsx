import { useEffect, useState } from "react";
import ConfirmDialog from "./ConfirmDialog.jsx";
import StatusBadge from "./StatusBadge.jsx";

export default function GameControlPanel({ game, gatewayOnline = false, disabled = false, onCommand }) {
  const [confirmStop, setConfirmStop] = useState(false);
  const active = ["running", "paused"].includes(game?.state);
  useEffect(() => {
    if (!active || disabled) setConfirmStop(false);
  }, [active, disabled]);
  return (
    <section className="card" aria-labelledby="game-controls-title">
      <div className="page-head">
        <h2 id="game-controls-title">Ovládání hry</h2>
        {game ? <StatusBadge status={game.state} /> : <span className="muted">Hra není připravena</span>}
      </div>
      <div className="actions">
        <button disabled={disabled || active} onClick={() => onCommand("reset")}>Reset</button>
        <button className="primary" disabled={disabled || game?.state !== "ready" || !gatewayOnline} onClick={() => onCommand("start")}>Start</button>
        {game?.state === "running" && <button disabled={disabled} onClick={() => onCommand("pause")}>Pauza</button>}
        {game?.state === "paused" && <button className="primary" disabled={disabled} onClick={() => onCommand("resume")}>Pokračovat</button>}
        <button className="danger" disabled={disabled || !active} onClick={() => setConfirmStop(true)}>Ukončit</button>
      </div>
      {game?.state === "ready" && !gatewayOnline && <p className="muted">Pro spuštění hry musí být gateway online.</p>}
      <ConfirmDialog open={confirmStop && active && !disabled} title="Ukončit hru?"
        message="Hra bude ukončena. Pokračovat v ní už nebude možné." withReason confirmLabel="Ukončit hru"
        onCancel={() => setConfirmStop(false)} onConfirm={(reason) => { setConfirmStop(false); onCommand("stop", { reason }); }} />
    </section>
  );
}
