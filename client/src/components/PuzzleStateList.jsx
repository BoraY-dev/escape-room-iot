import { useState } from "react";
import { formatTime } from "../game/format.js";

export default function PuzzleStateList({ puzzleStateList = [], gameState, disabled = false, onSolve, onUnsolve }) {
  const [runActions, setRunActions] = useState({});
  const active = ["running", "paused"].includes(gameState);
  return (
    <section className="card" aria-labelledby="puzzles-title">
      <h2 id="puzzles-title">Hádanky ({puzzleStateList.filter((p) => p.state === "solved").length}/{puzzleStateList.length})</h2>
      {puzzleStateList.length === 0 && <p>Hra nemá žádné hádanky.</p>}
      <div className="game-puzzles">
        {puzzleStateList.map((puzzle) => (
          <article className="game-puzzle" key={puzzle.puzzleId}>
            <div>
              <h3>{puzzle.name}</h3>
              <span className={`badge badge-${puzzle.state === "solved" ? "green" : "grey"}`}>{puzzle.state === "solved" ? "Vyřešená" : "Nevyřešená"}</span>
              {puzzle.state === "solved" && <p className="muted">{formatTime(puzzle.solvedAt)} · {puzzle.solvedBy === "gateway" ? "gateway" : "ručně"}</p>}
            </div>
            {active && <div className="game-puzzle-actions">
              {puzzle.state === "solved" ? <button disabled={disabled} onClick={() => onUnsolve(puzzle.puzzleId)}>Vrátit</button> : <>
                <label className="game-checkbox"><input type="checkbox" checked={runActions[puzzle.puzzleId] ?? true} disabled={disabled}
                  onChange={(e) => setRunActions({ ...runActions, [puzzle.puzzleId]: e.target.checked })} />Provést i akce (např. LED)</label>
                <button disabled={disabled} onClick={() => onSolve(puzzle.puzzleId, runActions[puzzle.puzzleId] ?? true)}>Vyřešit</button>
              </>}
            </div>}
          </article>
        ))}
      </div>
    </section>
  );
}
