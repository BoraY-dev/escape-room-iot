import { useEffect, useState } from "react";
import { formatDuration } from "../game/format.js";

export default function GameTimer({ game, receivedAt, stale = false }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (game?.state !== "running") return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [game?.state]);
  if (!game || game.state === "ready") return null;
  const delta = game.state === "running" ? Math.max(0, Math.floor((now - receivedAt) / 1000)) : 0;
  const remaining = Math.max(0, game.remainingSec - delta);
  return (
    <section className={`card game-timer ${remaining <= 60 ? "game-timer-urgent" : ""}`} aria-labelledby="timer-title">
      <h2 id="timer-title">Čas hry{stale ? " (orientační)" : ""}</h2>
      <div className="game-clock" aria-label="Zbývající čas">{formatDuration(remaining)}</div>
      <p>Zbývající čas · uplynulo <span data-testid="elapsed-time">{formatDuration(game.elapsedSec + delta)}</span></p>
      {game.state === "paused" && <p>Hra je pozastavena.</p>}
    </section>
  );
}
