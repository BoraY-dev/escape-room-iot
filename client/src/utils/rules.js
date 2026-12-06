// Pravidla hádanek „když – pak“: popisky, převod na větu a validace stejná jako v backendu
// (server/src/abl/scenario.js → validateRules).
//   describeRule(rule, devicesById)   → "Když Víko truhly: náklon > 45° → vyřešit, LED zelená: zapnout"
//   ruleProblem(rule, devicesById)    → null, nebo česky, co pravidlu chybí
//   toRuleDto(rule)                   → pravidlo pro puzzle/create a puzzle/update

// Které události podporuje který vstupní typ zařízení (LED je jen výstup)
export const INPUT_EVENTS = { button: ["press"], accelerometer: ["tilt", "move"], thermometer: ["temperature"] };
export const EVENTS_WITH_CONDITION = ["tilt", "temperature"];
export const RULE_LIMIT = 10;
export const ACTION_LIMIT = 5;
export const PUZZLE_LIMIT = 50;

export const EVENT_LABELS = { press: "stisk", tilt: "náklon", move: "pohyb", temperature: "teplota" };
export const EVENT_UNITS = { tilt: "°", temperature: " °C" };
export const OPERATOR_LABELS = { gt: ">", gte: "≥", lt: "<", lte: "≤" };
export const ACTION_LABELS = { solvePuzzle: "vyřešit hádanku", setLed: "nastavit LED" };
export const LED_STATE_LABELS = { on: "zapnout", off: "vypnout", blink: "blikat" };

export const isInputDevice = (device) => Boolean(INPUT_EVENTS[device.type]);

// Nové pravidlo v editoru: bez spouštěče, s akcí „vyřešit“ (hádanka musí jít vyřešit)
export const emptyRule = () => ({ trigger: { deviceId: "", eventType: "" }, condition: null, actionList: [{ type: "solvePuzzle" }] });

// Pravidlo z scenario/get → stav editoru (hodnota podmínky jako text kvůli poli <input>)
export function toRuleDraft(rule) {
  return {
    trigger: { ...rule.trigger },
    condition: rule.condition ? { operator: rule.condition.operator, value: String(rule.condition.value) } : null,
    actionList: rule.actionList.map((a) => ({ ...a })),
  };
}

export function toRuleDto(rule) {
  return {
    trigger: { deviceId: rule.trigger.deviceId, eventType: rule.trigger.eventType },
    ...(rule.condition && { condition: { operator: rule.condition.operator, value: Number(rule.condition.value) } }),
    actionList: rule.actionList.map((a) => (a.type === "setLed" ? { type: a.type, deviceId: a.deviceId, state: a.state } : { type: a.type })),
  };
}

const deviceName = (devicesById, id) => devicesById[id]?.name ?? "neznámé zařízení";

export function describeRule(rule, devicesById = {}) {
  const { trigger, condition, actionList } = rule;
  let when = `${deviceName(devicesById, trigger.deviceId)}: ${EVENT_LABELS[trigger.eventType] ?? trigger.eventType}`;
  if (condition) when += ` ${OPERATOR_LABELS[condition.operator] ?? condition.operator} ${condition.value}${EVENT_UNITS[trigger.eventType] ?? ""}`;
  const then = actionList.map((a) => (a.type === "setLed"
    ? `${deviceName(devicesById, a.deviceId)}: ${LED_STATE_LABELS[a.state] ?? a.state}`
    : "vyřešit"));
  return `Když ${when} → ${then.join(", ")}`;
}

// Kroky 1–4 z validateRules v backendu (zařízení, událost, podmínka, akce setLed)
export function ruleProblem(rule, devicesById = {}) {
  const trigger = devicesById[rule.trigger.deviceId];
  if (!trigger) return "Vyberte spouštěcí zařízení.";
  if (!(INPUT_EVENTS[trigger.type] ?? []).includes(rule.trigger.eventType)) return "Vyberte událost.";
  const needsCondition = EVENTS_WITH_CONDITION.includes(rule.trigger.eventType);
  if (needsCondition) {
    const { operator, value } = rule.condition ?? {};
    if (!OPERATOR_LABELS[operator] || value === "" || value == null || !Number.isFinite(Number(value))) return "Doplňte podmínku (porovnání a číslo).";
  }
  if (rule.actionList.length < 1 || rule.actionList.length > ACTION_LIMIT) return `Pravidlo musí mít 1–${ACTION_LIMIT} akcí.`;
  for (const a of rule.actionList) {
    if (a.type === "setLed" && (devicesById[a.deviceId]?.type !== "led" || !LED_STATE_LABELS[a.state])) return "U akce LED vyberte LED a stav.";
  }
  return null;
}

// Krok 5: aspoň jedno pravidlo hádanku vyřeší
export const canBeSolved = (ruleList) => ruleList.some((r) => r.actionList.some((a) => a.type === "solvePuzzle"));
