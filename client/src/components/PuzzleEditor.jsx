// Dialog pro vytvoření (puzzle/create) a úpravu (puzzle/update) hádanky (frontend.md → PuzzleEditor):
// název, poznámka pro game mastera, pořadí a 1–10 pravidel.
//   <PuzzleEditor open={open} puzzle={null} devices={deviceList} saving={…} error={…} onSave={(dtoIn) => …} onCancel={…} />
// onSave dostane dtoIn bez roomId / id – doplní ho routa. Limity jako backend: název 1–100, poznámka 0–2000, pořadí 1–50.
import { useEffect, useMemo, useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";
import RuleEditor from "./RuleEditor.jsx";
import { RULE_LIMIT, canBeSolved, emptyRule, ruleProblem, toRuleDraft, toRuleDto } from "../utils/rules.js";

export default function PuzzleEditor({ puzzle = null, devices = [], open = false, saving = false, error = null, onSave, onCancel }) {
  const isNew = puzzle === null;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [order, setOrder] = useState("");
  const [all, setAll] = useState(false);
  const [seconds, setSeconds] = useState("");
  const [rules, setRules] = useState([]);

  // jen podle `open` – rozepsaná hádanka se nesmí přepsat novým načtením dat
  useEffect(() => {
    if (!open) return;
    setAll(puzzle?.allWithinSec != null);
    setSeconds(puzzle?.allWithinSec ? String(puzzle.allWithinSec) : "");
    setName(puzzle?.name ?? "");
    setDescription(puzzle?.description ?? "");
    setOrder(puzzle ? String(puzzle.order) : "");
    setRules(puzzle ? puzzle.ruleList.map(toRuleDraft) : [emptyRule()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const devicesById = useMemo(() => Object.fromEntries(devices.map((d) => [d.id, d])), [devices]);
  if (!open) return null;

  const trimmedName = name.trim();
  const orderNum = Number(order);
  const orderValid = order === "" || (Number.isInteger(orderNum) && orderNum >= 1 && orderNum <= 50);
  const problems = rules.map((r) => ruleProblem(r, devicesById));
  const solvable = canBeSolved(rules);
  const windowSec = all ? Number(seconds) : null;
  const limitValid = !all || seconds === "" || (Number.isInteger(windowSec) && windowSec >= 1 && windowSec <= 14400);
  const valid = limitValid && (!all || rules.length >= 2) && trimmedName.length >= 1 && trimmedName.length <= 100 && orderValid && problems.every((p) => !p) && solvable;

  const updateRule = (i, rule) => setRules(rules.map((r, j) => (j === i ? rule : r)));

  function goBack() {
    if (saving) return;
    const changed = windowSec !== (puzzle?.allWithinSec ?? null) || name !== (puzzle?.name ?? "") || description !== (puzzle?.description ?? "") ||
      order !== (puzzle ? String(puzzle.order) : "") ||
      JSON.stringify(rules) !== JSON.stringify(puzzle ? puzzle.ruleList.map(toRuleDraft) : [emptyRule()]);
    if (!changed || window.confirm("Zahodit neuložené změny hádanky?")) onCancel();
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!valid || saving) return;
    const dtoIn = { name: trimmedName, description: description.trim(), ruleList: rules.map(toRuleDto) };
    if (all || puzzle?.allWithinSec != null) dtoIn.allWithinSec = windowSec;
    if (order !== "") dtoIn.order = orderNum; // u nové hádanky bez pořadí ji backend zařadí na konec
    onSave(dtoIn);
  }

  return (
    <div className="dialog-backdrop">
      <form className="dialog dialog-wide form" role="dialog" aria-modal="true" aria-labelledby="puzzle-editor-title" onSubmit={handleSubmit}>
        <div>
          <button type="button" className="link" onClick={goBack} disabled={saving}>← Zpět na scénář</button>
        </div>
        <h2 id="puzzle-editor-title">{isNew ? "Nová hádanka" : "Upravit hádanku"}</h2>
        <div className="form-row">
          <label className="grow">
            Název
            <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoFocus required />
          </label>
          <label>
            Pořadí
            <input
              type="number" min={1} max={50} step={1} value={order} placeholder={isNew ? "na konec" : undefined}
              className="input-order" onChange={(e) => setOrder(e.target.value)}
            />
          </label>
        </div>
        <label>
          Poznámka pro game mastera (nepovinná)
          <textarea value={description} maxLength={2000} rows={2} onChange={(e) => setDescription(e.target.value)} />
        </label>

        <div className="form-row">
          <label className="grow">
            Vyhodnocení pravidel
            <select value={all ? "all" : "any"} onChange={(e) => setAll(e.target.value === "all")}>
              <option value="any">Každé pravidlo samostatně (OR)</option>
              <option value="all">Všechna pravidla společně (AND)</option>
            </select>
          </label>
          {all && (
            <label>
              Limit pokusu (s)
              <input type="number" min={1} max={14400} step={1} placeholder="Bez limitu"
                value={seconds} onChange={(e) => setSeconds(e.target.value)} />
            </label>
          )}
        </div>
        {all && (
          <small className="muted">
            Splňte pravidla v libovolném pořadí. Každá událost se počítá jednou.
            Všechny akce se provedou až po splnění celé kombinace.
            {seconds && " Čas běží od první splněné podmínky. Po vypršení začíná nový pokus."}
          </small>
        )}
        {all && rules.length < 2 && <p className="rule-problem">Přidejte alespoň druhé pravidlo.</p>}
        {!limitValid && <p className="rule-problem">Zadejte 1 až 14 400 celých sekund nebo ponechte pole prázdné.</p>}

        {rules.map((rule, i) => (
          <RuleEditor
            key={i} index={i} rule={rule} devices={devices} problem={problems[i]}
            onChange={(r) => updateRule(i, r)}
            onRemove={rules.length > 1 ? () => setRules(rules.filter((_, j) => j !== i)) : undefined}
          />
        ))}
        <div>
          <button type="button" disabled={rules.length >= RULE_LIMIT} onClick={() => setRules([...rules, emptyRule()])}>
            + Přidat pravidlo
          </button>
          <small className="muted"> {rules.length} / {RULE_LIMIT}</small>
        </div>
        {!solvable && <p className="rule-problem">Aspoň jedno pravidlo musí obsahovat akci „vyřešit hádanku“.</p>}

        <ErrorMessage error={error} />
        <div className="dialog-actions">
          <button type="button" onClick={goBack} disabled={saving}>Zrušit</button>
          <button type="submit" className="primary" disabled={!valid || saving}>{saving ? "Ukládám…" : "Uložit"}</button>
        </div>
      </form>
    </div>
  );
}
