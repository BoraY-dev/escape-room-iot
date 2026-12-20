// Karta hádanky s pravidly převedenými do věty (frontend.md → PuzzleCard).
//   <PuzzleCard puzzle={p} devicesById={…} readOnly={!isOperator} disabled={gameInProgress} onEdit={…} onDelete={…} />
// readOnly skryje Upravit / Smazat (game master), disabled je jen zablokuje (probíhá hra).
import { describeRule } from "../utils/rules.js";

export default function PuzzleCard({ puzzle, devicesById = {}, readOnly = false, disabled = false, onEdit, onDelete }) {
  return (
    <article className="card puzzle-card">
      <div className="section-head">
        <h2><span className="puzzle-order">{puzzle.order}.</span> {puzzle.name}</h2>
        {!readOnly && (
          <div className="actions">
            <button onClick={onEdit} disabled={disabled}>Upravit</button>
            <button className="danger" onClick={onDelete} disabled={disabled}>Smazat</button>
          </div>
        )}
      </div>
      {puzzle.description && <p className="room-description muted">{puzzle.description}</p>}
      {puzzle.allWithinSec != null && (
        <p><strong>Všechna pravidla (AND)</strong> · {puzzle.allWithinSec
          ? `do ${puzzle.allWithinSec} s od první podmínky` : "bez limitu"} · akce až po splnění všech pravidel</p>
      )}
      <ul className="rule-list">
        {puzzle.ruleList.map((rule, i) => <li key={i}>{describeRule(rule, devicesById)}</li>)}
      </ul>
    </article>
  );
}
