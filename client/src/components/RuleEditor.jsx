// Jedno pravidlo „když – pak“ (frontend.md → RuleEditor): spouštěcí zařízení a událost, podmínka, 1–5 akcí.
//   <RuleEditor index={0} rule={rule} devices={deviceList} onChange={(rule) => …} onRemove={…} />
// onRemove chybí → pravidlo nejde odebrat (hádanka má aspoň jedno).
import {
  ACTION_LABELS, ACTION_LIMIT, EVENT_LABELS, EVENT_UNITS, EVENTS_WITH_CONDITION, INPUT_EVENTS, LED_STATE_LABELS,
  OPERATOR_LABELS, isInputDevice,
} from "../utils/rules.js";
import { DEVICE_TYPE_LABELS } from "../utils/format.js";

export default function RuleEditor({ index, rule, devices = [], problem = null, onChange, onRemove }) {
  const inputs = devices.filter(isInputDevice);
  const leds = devices.filter((d) => d.type === "led");
  const triggerDevice = devices.find((d) => d.id === rule.trigger.deviceId);
  const events = INPUT_EVENTS[triggerDevice?.type] ?? [];
  const needsCondition = EVENTS_WITH_CONDITION.includes(rule.trigger.eventType);

  // událost určuje, jestli pravidlo podmínku má (backend jinou kombinaci odmítne)
  function setTrigger(deviceId, eventType) {
    const condition = EVENTS_WITH_CONDITION.includes(eventType) ? (rule.condition ?? { operator: "gt", value: "" }) : null;
    onChange({ ...rule, trigger: { deviceId, eventType }, condition });
  }

  function selectDevice(deviceId) {
    const type = devices.find((d) => d.id === deviceId)?.type;
    const supported = INPUT_EVENTS[type] ?? [];
    // jediná možná událost se vybere sama, jinak zůstane původní, pokud ji nové zařízení umí
    const eventType = supported.length === 1 ? supported[0] : supported.includes(rule.trigger.eventType) ? rule.trigger.eventType : "";
    setTrigger(deviceId, eventType);
  }

  const setCondition = (patch) => onChange({ ...rule, condition: { ...rule.condition, ...patch } });
  const setActions = (actionList) => onChange({ ...rule, actionList });
  const updateAction = (i, patch) => setActions(rule.actionList.map((a, j) => (j === i ? { ...a, ...patch } : a)));

  // druhá akce bývá rozsvícení LED; bez LED v místnosti zbývá jen „vyřešit“
  function addAction() {
    setActions([...rule.actionList, leds.length ? { type: "setLed", deviceId: leds[0].id, state: "on" } : { type: "solvePuzzle" }]);
  }

  function changeActionType(i, type) {
    updateAction(i, type === "setLed" ? { type, deviceId: leds[0]?.id ?? "", state: "on" } : { type, deviceId: undefined, state: undefined });
  }

  return (
    <fieldset className="rule">
      <legend>Pravidlo {index + 1}</legend>
      {onRemove && <button type="button" className="link rule-remove" onClick={onRemove}>Odebrat pravidlo</button>}

      <div className="rule-row">
        <span className="rule-label">Když</span>
        <select value={rule.trigger.deviceId} onChange={(e) => selectDevice(e.target.value)} aria-label="Spouštěcí zařízení">
          <option value="">– zařízení –</option>
          {inputs.map((d) => <option key={d.id} value={d.id}>{d.name} ({DEVICE_TYPE_LABELS[d.type] ?? d.type})</option>)}
        </select>
        {triggerDevice && (
          <select value={rule.trigger.eventType} onChange={(e) => setTrigger(rule.trigger.deviceId, e.target.value)} aria-label="Událost">
            {events.length > 1 && <option value="">– událost –</option>}
            {events.map((ev) => <option key={ev} value={ev}>{EVENT_LABELS[ev]}</option>)}
          </select>
        )}
        {needsCondition && rule.condition && (
          <>
            <select value={rule.condition.operator} onChange={(e) => setCondition({ operator: e.target.value })} aria-label="Porovnání">
              {Object.entries(OPERATOR_LABELS).map(([op, label]) => <option key={op} value={op}>{label}</option>)}
            </select>
            <input
              type="number" step="any" className="rule-value" value={rule.condition.value} aria-label="Hodnota podmínky"
              onChange={(e) => setCondition({ value: e.target.value })}
            />
            <span className="muted">{EVENT_UNITS[rule.trigger.eventType]?.trim()}</span>
          </>
        )}
      </div>

      {rule.actionList.map((a, i) => (
        <div className="rule-row" key={i}>
          <span className="rule-label">{i === 0 ? "pak" : "a"}</span>
          <select value={a.type} onChange={(e) => changeActionType(i, e.target.value)} aria-label="Akce">
            {Object.entries(ACTION_LABELS).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </select>
          {a.type === "setLed" && (
            <>
              <select value={a.deviceId ?? ""} onChange={(e) => updateAction(i, { deviceId: e.target.value })} aria-label="LED">
                <option value="">– LED –</option>
                {leds.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={a.state ?? ""} onChange={(e) => updateAction(i, { state: e.target.value })} aria-label="Stav LED">
                {Object.entries(LED_STATE_LABELS).map(([state, label]) => <option key={state} value={state}>{label}</option>)}
              </select>
            </>
          )}
          {rule.actionList.length > 1 && (
            <button type="button" className="link" onClick={() => setActions(rule.actionList.filter((_, j) => j !== i))}>Odebrat</button>
          )}
        </div>
      ))}

      <div className="rule-row">
        <button
          type="button" className="link" disabled={rule.actionList.length >= ACTION_LIMIT}
          onClick={addAction}
        >
          + Přidat akci
        </button>
        {problem && <span className="rule-problem">{problem}</span>}
      </div>
    </fieldset>
  );
}
