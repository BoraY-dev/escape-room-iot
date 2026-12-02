// Demo data pro `npm run dev:memory`, aby frontend měl na čem pracovat bez skutečného HW:
//  - „Demo místnost“ se simulovanou gateway (registrace + heartbeat à 30 s → gateway i zařízení online),
//    7 zařízeními jako prototyp (node1.*) a ukázkovým scénářem se 3 hádankami (jako play.js demo),
//  - „Prázdná místnost“ bez gateway a zařízení (prázdné stavy, zablokované Řízení hry).
// Vše jde přes HTTP API – stejná validace a logika jako u skutečné gateway a frontendu.
const DEVICES = [
  { hwId: "node1.btn1", type: "button" }, { hwId: "node1.btn2", type: "button" }, { hwId: "node1.btn3", type: "button" },
  { hwId: "node1.acc1", type: "accelerometer" }, { hwId: "node1.temp1", type: "thermometer" },
  { hwId: "node1.led1", type: "led" }, { hwId: "node1.led2", type: "led" },
];

export async function seedDemo(baseUrl, { email, password }) {
  async function call(method, path, body, token) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status} ${JSON.stringify(json.uuAppErrorMap)}`);
    return json;
  }

  const { token } = await call("POST", "/user/login", { email, password });
  const room = await call("POST", "/room/create", { name: "Demo místnost", description: "Simulovaná gateway a zařízení prototypu.", timeLimitMin: 15 }, token);
  await call("POST", "/room/create", { name: "Prázdná místnost", description: "Bez gateway – pro prázdné stavy." }, token);

  // simulovaná gateway: založení (provozovatel) → registrace kódem → heartbeat se seznamem zařízení
  const { registrationCode } = await call("POST", "/gateway/create", { roomId: room.id, name: "Simulovaná gateway" }, token);
  const { accessToken, heartbeatIntervalSec } = await call("POST", "/gateway/register", { registrationCode });
  let revision = 0;
  const heartbeat = async () => {
    const out = await call("POST", "/gateway/heartbeat", { scenarioRevision: revision, deviceList: DEVICES }, accessToken);
    revision = out.scenarioRevision; // jako by si gateway konfiguraci hned stáhla
    // povely (LED) jen potvrdíme, ať nečekají ve frontě
    if (out.pendingCommandCount) {
      const { itemList } = await call("GET", "/gateway/getCommands", undefined, accessToken);
      if (itemList?.length) await call("POST", "/gateway/ackCommands", { commandIdList: itemList.map((c) => c.id) }, accessToken);
    }
    return out;
  };
  const { deviceList } = await heartbeat();
  setInterval(() => heartbeat().catch((e) => console.error("Simulovaná gateway:", e.message)), heartbeatIntervalSec * 1000).unref();

  // ukázkový scénář (stejný jako play.js demo)
  const dev = Object.fromEntries(deviceList.map((d) => [d.hwId, d.id]));
  await call("POST", "/scenario/update", { roomId: room.id, timeLimitMin: 15, hintDeviceId: dev["node1.btn1"] }, token);
  const puzzles = [
    { name: "Otevři truhlu", description: "Nakloň truhlu o víc než 45°. Rozsvítí se zelená LED.",
      ruleList: [{ trigger: { deviceId: dev["node1.acc1"], eventType: "tilt" }, condition: { operator: "gt", value: 45 },
        actionList: [{ type: "solvePuzzle" }, { type: "setLed", deviceId: dev["node1.led1"], state: "on" }] }] },
    { name: "Tajné tlačítko", description: "Stiskni tlačítko 2. Červená LED zabliká.",
      ruleList: [{ trigger: { deviceId: dev["node1.btn2"], eventType: "press" },
        actionList: [{ type: "solvePuzzle" }, { type: "setLed", deviceId: dev["node1.led2"], state: "blink" }] }] },
    { name: "Zahřej teploměr", description: "Zahřej teploměr rukou na 28 °C a víc.",
      ruleList: [{ trigger: { deviceId: dev["node1.temp1"], eventType: "temperature" }, condition: { operator: "gte", value: 28 },
        actionList: [{ type: "solvePuzzle" }] }] },
  ];
  for (const p of puzzles) await call("POST", "/puzzle/create", { roomId: room.id, ...p }, token);
  await heartbeat(); // gateway „stáhne“ novou revizi scénáře
}
