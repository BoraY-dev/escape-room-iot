// Návrh frontendu (milník 9) na jednom místě: vstupní bod, routy, komponenty.
// Vygeneruje dokumentaci docs/03-application-model/frontend.md a tři stránky pro uuMK
// (User view entry points, Routes, Components) včetně diagramů komponent v uuDraw.
//
//   node docs/tools/build-frontend-docs.mjs <složka pro stránky uuMK>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDiagram, wrap } from "./uubml.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = process.argv[2] ?? path.join(ROOT, "docs", "tools", "out");

// ---------------------------------------------------------------------------
// Vstupní bod
// ---------------------------------------------------------------------------
const ENTRY = {
  name: "Webová aplikace Escape Room",
  description: "React aplikace (Vite) pro provozovatele a game mastery. Komunikuje s backendem přes HTTPS (uuCommandy, JWT z user/login). " +
    "Hráč aplikaci nepoužívá, ovládá jen fyzické předměty v místnosti.",
  url: "https://<adresa frontendu> (nasazení v týdnu 12), lokálně http://localhost:5173",
};

// ---------------------------------------------------------------------------
// Routy
// ---------------------------------------------------------------------------
const routes = [
  {
    name: "Login",
    uri: "/login",
    profiles: "veřejná (bez přihlášení)",
    useCases: "všechny (předpoklad práce v aplikaci)",
    description: "Přihlášení e-mailem a heslem. Po úspěchu uloží JWT (sessionStorage) a údaje o uživateli a přesměruje na původně požadovanou routu, jinak na přehled místností.",
    commands: ["user/login"],
    props: [
      { name: "redirectTo", type: "string", default: "\"/\"", desc: "Kam po přihlášení přesměrovat; z query parametru ?redirect, který nastaví ProtectedRoute." },
    ],
    tree: ["LoginForm", "ErrorMessage"],
    render: [
      { component: "Login", rule: "Do not display if: uživatel je přihlášený (platný token) – rovnou přesměruje na redirectTo." },
      { component: "LoginForm – tlačítko Přihlásit", rule: "Disabled if: prázdný e-mail nebo heslo, nebo probíhá přihlášení." },
      { component: "ErrorMessage", rule: "Do not display if: poslední pokus nevrátil chybu (invalidCredentials, tooManyRequests)." },
    ],
  },
  {
    name: "RoomList",
    uri: "/",
    profiles: "Operators, GameMasters",
    useCases: "US02, US03 (BUC02, BUC05)",
    description: "Přehled všech místností provozovny se stavem gateway, počtem online zařízení a stavem aktuální hry. Výchozí obrazovka po přihlášení; provozovatel tu zakládá nové místnosti.",
    commands: ["room/list (obnovení à 10 s)", "room/create"],
    props: [
      { name: "page", type: "number", default: "0", desc: "Index stránky seznamu (query ?page), předává se jako pageInfo.pageIndex." },
    ],
    tree: [{ name: "AppLayout", children: [{ name: "RoomTile", note: "pro každou místnost", children: ["StatusBadge"] }, "RoomForm", "ErrorMessage"] }],
    render: [
      { component: "Tlačítko Nová místnost a RoomForm", rule: "Do not display if: profil volajícího není Operators." },
      { component: "RoomTile – odkaz Scénář", rule: "Do not display if: profil není Operators ani GameMasters (route ScenarioEditor je pro game mastera jen ke čtení)." },
      { component: "RoomTile – odkaz Řízení hry", rule: "Disabled if: místnost nemá gateway (hru by nebylo možné spustit)." },
      { component: "Prázdný stav „Zatím žádná místnost“", rule: "Do not display if: pageInfo.total > 0." },
    ],
  },
  {
    name: "RoomDetail",
    uri: "/rooms/:roomId",
    profiles: "Operators, GameMasters (úpravy jen Operators)",
    useCases: "US01, US02, US03 (BUC01, BUC02)",
    description: "Detail místnosti: údaje místnosti, gateway (založení, registrační kód, smazání) a zařízení, která gateway nahlásila, s online stavem a poslední hodnotou. Provozovatel tu zařízení pojmenuje.",
    commands: ["room/get", "device/list (obnovení à 10 s)", "room/update", "room/delete", "device/update", "gateway/create", "gateway/delete"],
    props: [
      { name: "roomId", type: "string (ObjectId)", default: "–", desc: "Id místnosti z URL. Neexistující nebo cizí místnost (roomDoesNotExist) → hláška a odkaz zpět na přehled." },
    ],
    tree: [{ name: "AppLayout", children: ["RoomForm", { name: "GatewayPanel", children: ["StatusBadge"] }, { name: "DeviceTable", children: ["StatusBadge"] }, "ConfirmDialog", "ErrorMessage"] }],
    render: [
      { component: "Tlačítka Upravit / Smazat místnost, přejmenování zařízení, Vytvořit / Smazat gateway", rule: "Do not display if: profil je GameMasters (jen čtení)." },
      { component: "Tlačítko Smazat místnost", rule: "Disabled if: místnost má gateway (roomHasGateway) nebo běží či je pozastavená hra." },
      { component: "GatewayPanel – Vytvořit gateway", rule: "Do not display if: místnost už gateway má (i ve stavu pending)." },
      { component: "GatewayPanel – Smazat gateway", rule: "Disabled if: hra running nebo paused (gameInProgress)." },
      { component: "GatewayPanel – registrační kód", rule: "Do not display if: dialog s kódem byl zavřen – kód vrací jen gateway/create a znovu ho získat nelze." },
      { component: "DeviceTable", rule: "Do not display if: místnost nemá žádná zařízení – místo tabulky návod „připojte node a zaregistrujte gateway“." },
    ],
  },
  {
    name: "ScenarioEditor",
    uri: "/rooms/:roomId/scenario",
    profiles: "Operators (GameMasters jen čtení)",
    useCases: "US04, US16 (BUC03)",
    description: "Editor scénáře: časový limit, tlačítko pro nápovědu a hádanky složené z pravidel „když – pak“ (spouštěcí zařízení a událost, podmínka, akce). Každá změna zvýší revizi scénáře a gateway si pravidla stáhne.",
    commands: ["scenario/get", "room/get (běžící hra zamyká úpravy)", "device/list (zařízení pro výběr v pravidlech)", "scenario/update", "puzzle/create", "puzzle/update", "puzzle/delete"],
    props: [
      { name: "roomId", type: "string (ObjectId)", default: "–", desc: "Id místnosti z URL." },
    ],
    tree: [{ name: "AppLayout", children: ["ScenarioSettings", { name: "PuzzleCard", note: "pro každou hádanku" }, { name: "PuzzleEditor", children: [{ name: "RuleEditor", note: "1–10 pravidel" }] }, "ConfirmDialog", "ErrorMessage"] }],
    render: [
      { component: "Všechny ovládací prvky úprav (Uložit, Přidat hádanku, Upravit, Smazat)", rule: "Do not display if: profil je GameMasters." },
      { component: "Všechny ovládací prvky úprav", rule: "Disabled if: hra v místnosti running nebo paused (gameInProgress) – zobrazí se hláška „Během hry nelze měnit scénář“." },
      { component: "Tlačítko Přidat hádanku", rule: "Disabled if: scénář má 50 hádanek (puzzleLimitExceeded)." },
      { component: "ScenarioSettings – výběr tlačítka pro nápovědu", rule: "Disabled if: místnost nemá žádné zařízení typu button." },
      { component: "PuzzleEditor – Uložit", rule: "Disabled if: chybí název, žádné pravidlo neobsahuje akci „vyřešit“ nebo pravidlo s tilt / temperature nemá podmínku (stejná validace jako backend)." },
    ],
  },
  {
    name: "GameControl",
    uri: "/rooms/:roomId/game",
    profiles: "Operators, GameMasters",
    useCases: "US09, US10, US11, US12, US13, US14 (BUC05, BUC06)",
    description: "Řízení hry a živý přehled pro game mastera: stav a čas hry, hádanky s ručním vyřešením a vrácením, upozornění (nápověda, vypršení času, offline zařízení) a proud událostí. Data obnovuje dotazem game/getCurrent každé 2 s.",
    commands: ["game/getCurrent (polling à 2 s s eventsSince)", "game/reset", "game/start", "game/pause", "game/resume", "game/stop", "game/solvePuzzle", "game/unsolvePuzzle"],
    props: [
      { name: "roomId", type: "string (ObjectId)", default: "–", desc: "Id místnosti z URL." },
    ],
    tree: [{ name: "AppLayout", children: ["GameControlPanel", "GameTimer", "PuzzleStateList", "AlertList", "EventFeed", "ConfirmDialog"] }],
    render: [
      { component: "GameTimer, PuzzleStateList", rule: "Do not display if: místnost nemá hru (game null) – místo nich výzva „Připravte místnost tlačítkem Reset“." },
      { component: "GameControlPanel – Reset", rule: "Disabled if: hra running nebo paused." },
      { component: "GameControlPanel – Start", rule: "Disabled if: stav hry není ready nebo gateway je offline (gatewayOffline)." },
      { component: "GameControlPanel – Pauza / Pokračovat", rule: "Do not display if: Pauza – stav není running; Pokračovat – stav není paused." },
      { component: "GameControlPanel – Ukončit", rule: "Disabled if: stav není running ani paused. Před odesláním potvrzení v ConfirmDialog s důvodem." },
      { component: "PuzzleStateList – Vyřešit / Vrátit", rule: "Do not display if: hra není running ani paused; Vyřešit – hádanka už je vyřešená; Vrátit – hádanka není vyřešená." },
      { component: "AlertList – upozornění na nápovědu", rule: "Do not display if: žádost o nápovědu je starší než 2 minuty (alertList ji už nevrací)." },
    ],
  },
  {
    name: "NotFound",
    uri: "*",
    profiles: "všechny",
    useCases: "–",
    description: "Stránka pro neexistující adresu s odkazem na přehled místností (nebo na přihlášení, není-li uživatel přihlášený).",
    commands: [],
    props: [],
    tree: ["AppLayout"],
    render: [
      { component: "Odkaz Přehled místností", rule: "Do not display if: uživatel není přihlášený (zobrazí se odkaz Přihlásit)." },
    ],
  },
];

// ---------------------------------------------------------------------------
// Komponenty
// ---------------------------------------------------------------------------
const components = [
  {
    name: "AppLayout",
    description: "Rozvržení přihlášené části: horní lišta s názvem aplikace, drobečkovou navigací a uživatelem (jméno, role, Odhlásit). Obsah routy vykreslí pod lištou.",
    props: [
      { name: "title", type: "string", default: "–", desc: "Nadpis obrazovky." },
      { name: "breadcrumbs", type: "array of { label, to }", default: "[]", desc: "Drobečková navigace, např. Místnosti › Pirátská kajuta › Řízení hry." },
      { name: "children", type: "node", default: "–", desc: "Obsah routy." },
    ],
    children: [],
    render: [{ component: "Uživatel a Odhlásit", rule: "Do not display if: uživatel není přihlášený (route NotFound bez přihlášení)." }],
  },
  {
    name: "ProtectedRoute",
    description: "Obal rout, které vyžadují přihlášení. Bez platného tokenu (nebo po odpovědi 401) přesměruje na /login?redirect=<aktuální adresa>; při nepovoleném profilu zobrazí „Nemáte oprávnění“.",
    props: [
      { name: "profiles", type: "array of string", default: "[\"Operators\", \"GameMasters\"]", desc: "Profily, které smí routu otevřít." },
      { name: "children", type: "node", default: "–", desc: "Chráněná routa." },
    ],
    children: [],
    render: [{ component: "children", rule: "Do not display if: chybí platný token nebo profil uživatele není v profiles." }],
  },
  {
    name: "LoginForm",
    description: "Formulář e-mail + heslo. Validuje délky jako backend (e-mail 3–254 znaků, heslo 1–200) a volá user/login.",
    props: [
      { name: "onSubmit", type: "func({ email, password })", default: "–", desc: "Odeslání přihlášení." },
      { name: "loading", type: "bool", default: "false", desc: "Probíhá přihlášení." },
      { name: "error", type: "object | null", default: "null", desc: "uuAppErrorMap poslední chyby." },
    ],
    children: ["ErrorMessage"],
    render: [{ component: "Tlačítko Přihlásit", rule: "Disabled if: loading nebo prázdný e-mail či heslo." }],
  },
  {
    name: "ErrorMessage",
    description: "Převede uuAppErrorMap z odpovědi backendu na srozumitelnou českou hlášku (např. roomNameAlreadyExists → „Místnost s tímto názvem už existuje“). Neznámé kódy zobrazí obecně.",
    props: [
      { name: "errorMap", type: "object | null", default: "null", desc: "uuAppErrorMap z odpovědi." },
      { name: "onClose", type: "func", default: "–", desc: "Zavření hlášky." },
    ],
    children: [],
    render: [{ component: "ErrorMessage", rule: "Do not display if: errorMap neobsahuje žádnou položku typu error ani warning." }],
  },
  {
    name: "StatusBadge",
    description: "Barevný štítek stavu: online / offline / pending pro gateway a zařízení, ready / running / paused / completed / expired / terminated pro hru.",
    props: [
      { name: "status", type: "string", default: "–", desc: "Stav (online, offline, pending, ready, running, paused, completed, expired, terminated)." },
      { name: "label", type: "string", default: "podle status", desc: "Vlastní text štítku." },
    ],
    children: [],
    render: [],
  },
  {
    name: "RoomTile",
    description: "Dlaždice místnosti v přehledu: název, stav gateway, počet online zařízení (x / y), stav aktuální hry a odkazy Detail, Scénář a Řízení hry.",
    props: [
      { name: "room", type: "object (položka room/list)", default: "–", desc: "Místnost s gateway, deviceSummary a currentGameState." },
    ],
    children: ["StatusBadge"],
    render: [{ component: "Odkaz Řízení hry", rule: "Disabled if: room.gateway je null." }],
  },
  {
    name: "RoomForm",
    description: "Dialog pro založení (room/create: název, popis, časový limit) a úpravu místnosti (room/update: název, popis).",
    props: [
      { name: "room", type: "object | null", default: "null", desc: "Upravovaná místnost; null = nová." },
      { name: "open", type: "bool", default: "false", desc: "Dialog je otevřený." },
      { name: "onSave", type: "func(dtoIn)", default: "–", desc: "Uložení." },
      { name: "onCancel", type: "func", default: "–", desc: "Zavření bez uložení." },
    ],
    children: ["ErrorMessage"],
    render: [
      { component: "Pole Časový limit", rule: "Do not display if: room není null (limit se mění ve scénáři)." },
      { component: "Tlačítko Uložit", rule: "Disabled if: název je prázdný nebo delší než 100 znaků." },
    ],
  },
  {
    name: "GatewayPanel",
    description: "Stav gateway místnosti (pending / active, online, poslední kontakt). Provozovatel tu gateway založí – jednou zobrazí registrační kód s platností 24 h a tlačítkem Kopírovat – nebo ji smaže.",
    props: [
      { name: "roomId", type: "string", default: "–", desc: "Místnost." },
      { name: "gateway", type: "object | null", default: "null", desc: "Gateway z room/get." },
      { name: "canEdit", type: "bool", default: "false", desc: "Profil Operators." },
      { name: "gameInProgress", type: "bool", default: "false", desc: "Hra running nebo paused." },
      { name: "onChange", type: "func", default: "–", desc: "Po založení / smazání znovu načte místnost." },
    ],
    children: ["StatusBadge", "ConfirmDialog", "ErrorMessage"],
    render: [
      { component: "Vytvořit gateway", rule: "Do not display if: gateway není null nebo !canEdit." },
      { component: "Smazat gateway", rule: "Disabled if: gameInProgress. Do not display if: !canEdit." },
    ],
  },
  {
    name: "DeviceTable",
    description: "Tabulka zařízení místnosti: název, hwId, typ, online, poslední kontakt a poslední hodnota (např. náklon 12°, 23 °C). Provozovatel přejmenuje zařízení přímo v tabulce (device/update).",
    props: [
      { name: "devices", type: "array (itemList z device/list)", default: "[]", desc: "Zařízení." },
      { name: "canEdit", type: "bool", default: "false", desc: "Profil Operators." },
      { name: "onRename", type: "func(id, name)", default: "–", desc: "Přejmenování." },
    ],
    children: ["StatusBadge"],
    render: [{ component: "Ikona úpravy názvu", rule: "Do not display if: !canEdit." }],
  },
  {
    name: "ScenarioSettings",
    description: "Nastavení scénáře: časový limit (5–240 min) a tlačítko, kterým hráči žádají o nápovědu (US16).",
    props: [
      { name: "scenario", type: "object (scenario/get)", default: "–", desc: "Scénář." },
      { name: "buttons", type: "array of device", default: "[]", desc: "Zařízení typu button pro výběr." },
      { name: "readOnly", type: "bool", default: "false", desc: "GameMasters nebo běžící hra." },
      { name: "onSave", type: "func(dtoIn)", default: "–", desc: "scenario/update." },
    ],
    children: [],
    render: [{ component: "Uložit", rule: "Do not display if: readOnly." }],
  },
  {
    name: "PuzzleCard",
    description: "Karta hádanky s pravidly převedenými do věty, např. „Když Víko truhly: náklon > 45° → vyřešit, LED zelená: zapnout“.",
    props: [
      { name: "puzzle", type: "object (puzzle)", default: "–", desc: "Hádanka s ruleList." },
      { name: "devicesById", type: "object", default: "{}", desc: "Mapa deviceId → zařízení pro názvy v textu pravidel." },
      { name: "readOnly", type: "bool", default: "false", desc: "Bez úprav." },
      { name: "onEdit", type: "func", default: "–", desc: "Otevře PuzzleEditor." },
      { name: "onDelete", type: "func", default: "–", desc: "puzzle/delete po potvrzení." },
    ],
    children: [],
    render: [{ component: "Upravit / Smazat", rule: "Do not display if: readOnly." }],
  },
  {
    name: "PuzzleEditor",
    description: "Dialog pro vytvoření a úpravu hádanky (puzzle/create, puzzle/update): název, poznámka pro game mastera, pořadí a 1–10 pravidel.",
    props: [
      { name: "puzzle", type: "object | null", default: "null", desc: "Upravovaná hádanka; null = nová." },
      { name: "devices", type: "array of device", default: "[]", desc: "Zařízení místnosti." },
      { name: "open", type: "bool", default: "false", desc: "Dialog je otevřený." },
      { name: "onSave", type: "func(dtoIn)", default: "–", desc: "Uložení." },
      { name: "onCancel", type: "func", default: "–", desc: "Zavření." },
    ],
    children: ["RuleEditor", "ErrorMessage"],
    render: [
      { component: "Přidat pravidlo", rule: "Disabled if: hádanka má 10 pravidel." },
      { component: "Uložit", rule: "Disabled if: žádné pravidlo nemá akci „vyřešit“ nebo některé pravidlo není úplné." },
    ],
  },
  {
    name: "RuleEditor",
    description: "Jedno pravidlo „když – pak“: spouštěcí zařízení (jen vstupy) a jeho událost, podmínka (operátor a hodnota) a 1–5 akcí (vyřešit hádanku, nastavit LED zapnout / vypnout / blikat).",
    props: [
      { name: "rule", type: "object (ruleType)", default: "–", desc: "Pravidlo." },
      { name: "devices", type: "array of device", default: "[]", desc: "Zařízení místnosti." },
      { name: "onChange", type: "func(rule)", default: "–", desc: "Změna pravidla." },
      { name: "onRemove", type: "func", default: "–", desc: "Odebrání pravidla." },
    ],
    children: [],
    render: [
      { component: "Výběr události", rule: "Do not display if: není vybrané spouštěcí zařízení. Nabízí jen události typu zařízení (tlačítko: stisk; akcelerometr: náklon, pohyb; teploměr: teplota)." },
      { component: "Podmínka", rule: "Do not display if: událost je stisk nebo pohyb." },
      { component: "Výběr LED a stavu akce", rule: "Do not display if: typ akce není „nastavit LED“." },
    ],
  },
  {
    name: "GameControlPanel",
    description: "Ovládání hry podle stavu: Reset, Start, Pauza / Pokračovat, Ukončit. Varování z odpovědi (gatewayOffline, devicesOffline) zobrazí u tlačítek.",
    props: [
      { name: "game", type: "object | null", default: "null", desc: "Hra z game/getCurrent." },
      { name: "gatewayOnline", type: "bool", default: "false", desc: "Gateway online (alert gatewayOffline chybí)." },
      { name: "onCommand", type: "func(name, dtoIn)", default: "–", desc: "Zavolá game/reset, start, pause, resume nebo stop." },
    ],
    children: ["ConfirmDialog"],
    render: [
      { component: "Start", rule: "Disabled if: game.state není ready nebo !gatewayOnline." },
      { component: "Reset", rule: "Disabled if: game.state je running nebo paused." },
    ],
  },
  {
    name: "GameTimer",
    description: "Uplynulý a zbývající čas hry. Mezi dotazy (2 s) dopočítává čas lokálně každou sekundu z remainingSec; při pauze stojí, poslední minuta se zvýrazní.",
    props: [{ name: "game", type: "object", default: "–", desc: "Hra (elapsedSec, remainingSec, state)." }],
    children: [],
    render: [{ component: "GameTimer", rule: "Do not display if: game je null nebo state je ready." }],
  },
  {
    name: "PuzzleStateList",
    description: "Seznam hádanek hry se stavem, časem vyřešení a tím, kdo hádanku vyřešil (gateway / ručně). Game master tu hádanku ručně vyřeší (s volbou „provést akce“, např. rozsvítit LED) nebo vrátí.",
    props: [
      { name: "puzzleStateList", type: "array", default: "[]", desc: "Hádanky hry." },
      { name: "gameState", type: "string", default: "–", desc: "Stav hry." },
      { name: "onSolve", type: "func(puzzleId, runActions)", default: "–", desc: "game/solvePuzzle." },
      { name: "onUnsolve", type: "func(puzzleId)", default: "–", desc: "game/unsolvePuzzle." },
    ],
    children: [],
    render: [{ component: "Vyřešit / Vrátit", rule: "Do not display if: gameState není running ani paused." }],
  },
  {
    name: "AlertList",
    description: "Upozornění pro game mastera: žádost o nápovědu (2 minuty od stisku), vypršení času, offline gateway a offline zařízení (US12, US13). Nová žádost o nápovědu se zvýrazní zvukem a barvou.",
    props: [
      { name: "alertList", type: "array", default: "[]", desc: "alertList z game/getCurrent." },
      { name: "devicesById", type: "object", default: "{}", desc: "Názvy zařízení k upozorněním deviceOffline." },
    ],
    children: [],
    render: [{ component: "AlertList", rule: "Do not display if: alertList je prázdný." }],
  },
  {
    name: "EventFeed",
    description: "Proud událostí hry od nejnovější: události zařízení, vyřešení hádanek, zásahy game mastera a systémové události. Nové události připojuje podle eventsSince (nejvyšší přijaté createdAt).",
    props: [
      { name: "eventList", type: "array", default: "[]", desc: "Nashromážděné události." },
      { name: "maxItems", type: "number", default: "50", desc: "Kolik událostí zobrazit." },
    ],
    children: [],
    render: [],
  },
  {
    name: "ConfirmDialog",
    description: "Potvrzení nevratné akce (smazání místnosti, gateway nebo hádanky, ukončení hry), volitelně s polem pro důvod (game/stop reason).",
    props: [
      { name: "open", type: "bool", default: "false", desc: "Dialog je otevřený." },
      { name: "title", type: "string", default: "–", desc: "Nadpis." },
      { name: "message", type: "string", default: "–", desc: "Text potvrzení." },
      { name: "withReason", type: "bool", default: "false", desc: "Zobrazit pole Důvod (max. 500 znaků)." },
      { name: "onConfirm", type: "func(reason?)", default: "–", desc: "Potvrzení." },
      { name: "onCancel", type: "func", default: "–", desc: "Zrušení." },
    ],
    children: [],
    render: [{ component: "Pole Důvod", rule: "Do not display if: !withReason." }],
  },
];

const compByName = new Map(components.map((c) => [c.name, c]));

// ---------------------------------------------------------------------------
// Kontroly konzistence návrhu
// ---------------------------------------------------------------------------
const treeNames = (tree) => tree.flatMap((n) => (typeof n === "string" ? [n] : [n.name, ...treeNames(n.children ?? [])]));
for (const r of routes) for (const n of treeNames(r.tree)) if (!compByName.has(n)) throw new Error(`route ${r.name}: neznámá komponenta ${n}`);
for (const c of components) for (const n of c.children) if (!compByName.has(n)) throw new Error(`komponenta ${c.name}: neznámé dítě ${n}`);
// kde se komponenta používá (pro diagram „použito v“)
const usedIn = new Map(components.map((c) => [c.name, new Set()]));
for (const r of routes) {
  const walk = (parent, nodes) => nodes.forEach((n) => {
    const name = typeof n === "string" ? n : n.name;
    usedIn.get(name).add(parent);
    if (typeof n !== "string") walk(name, n.children ?? []);
  });
  walk(`route ${r.name}`, r.tree);
}
for (const c of components) for (const ch of c.children) usedIn.get(ch).add(c.name);
usedIn.get("ProtectedRoute").add("App (router)");
const unused = components.filter((c) => !usedIn.get(c.name).size).map((c) => c.name);
if (unused.length) throw new Error(`nepoužité komponenty: ${unused.join(", ")}`);

// ---------------------------------------------------------------------------
// Diagramy
// ---------------------------------------------------------------------------
const W = 200;
const GAP = 32;
const LEVEL = 120;

// Strom komponent: kořen nahoře, děti pod ním, šířka podle počtu listů
function treeDiagram(root, tree) {
  const nodes = [];
  const edges = [];
  let key = 0;
  const leaves = (n) => (n.children?.length ? n.children.reduce((s, c) => s + leaves(c), 0) : 1);
  const norm = (n) => (typeof n === "string" ? { name: n, children: [] } : { ...n, children: (n.children ?? []).map(norm) });
  const top = { ...root, children: tree.map(norm) };
  function place(n, depth, x0) {
    const k = `n${key++}`;
    const span = leaves(n) * (W + GAP);
    nodes.push({ key: k, title: n.name, lines: n.lines ?? (n.note ? [n.note] : []), x: 24 + x0 + (span - W - GAP) / 2, y: 24 + depth * LEVEL, w: W });
    let x = x0;
    for (const c of n.children ?? []) {
      const ck = place(c, depth + 1, x);
      edges.push({ from: k, to: ck, fromSide: "bottom", toSide: "top" });
      x += leaves(c) * (W + GAP);
    }
    return k;
  }
  place(top, 0, 0);
  return buildDiagram(nodes, edges);
}

// Komponenta: „použito v“ nahoře, komponenta uprostřed, její děti dole
function componentDiagram(c) {
  const parents = [...usedIn.get(c.name)];
  const nodes = [];
  const edges = [];
  const row = (items, y, prefix) => items.map((title, i) => {
    const total = items.length * (W + GAP) - GAP;
    const width = Math.max(parents.length, c.children.length, 1) * (W + GAP) - GAP;
    const k = `${prefix}${i}`;
    nodes.push({ key: k, title, lines: prefix === "p" ? ["použito v"] : [], x: 24 + (width - total) / 2 + i * (W + GAP), y, w: W });
    return k;
  });
  const pk = row(parents, 24, "p");
  const [ck] = row([c.name], 24 + LEVEL, "c");
  nodes.find((n) => n.key === ck).lines = ["komponenta"];
  const kk = row(c.children, 24 + 2 * LEVEL, "k");
  pk.forEach((k) => edges.push({ from: k, to: ck, fromSide: "bottom", toSide: "top" }));
  kk.forEach((k) => edges.push({ from: ck, to: k, fromSide: "bottom", toSide: "top" }));
  return buildDiagram(nodes, edges);
}

// Vstupní bod: routy a navigace mezi nimi
function entryDiagram() {
  const n = (key, title, uri, x, y) => ({ key, title, lines: [uri], x, y, w: 220 });
  const nodes = [
    n("login", "Login", "/login", 24, 24),
    n("list", "RoomList", "/", 360, 24),
    n("detail", "RoomDetail", "/rooms/:roomId", 696, 24),
    n("scenario", "ScenarioEditor", "/rooms/:roomId/scenario", 696, 184),
    n("game", "GameControl", "/rooms/:roomId/game", 1032, 184),
    n("nf", "NotFound", "*", 24, 184),
  ];
  const edges = [
    { from: "login", to: "list", label: "přihlášení" },
    { from: "list", to: "detail", label: "Detail" },
    { from: "detail", to: "scenario", label: "Scénář", fromSide: "bottom", toSide: "top" },
    { from: "detail", to: "game", label: "Řízení hry", fromSide: "right", toSide: "top" },
    { from: "nf", to: "list", label: "zpět", fromSide: "right", toSide: "bottom", dashed: false },
  ];
  return buildDiagram(nodes, edges);
}

// ---------------------------------------------------------------------------
// uu5String (formát stránek uuMK, jako Command List)
// ---------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (v) => JSON.stringify(v, null, 2).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const attrText = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const text = (html) => `<Uu5RichTextBricks.Block uu5String="${attrText(`<uu5string/>${html}`)}"/>`;
const table = (columns, rows) =>
  `<Uu5TilesBricks.Table data="<uu5json/>${attr(rows)}" columns="<uu5json/>${attr(columns.map((h) => ({ header: h })))}" theme="allBorders"/>`;
const keyValue = (rows) =>
  `<Uu5TilesBricks.Table data="<uu5json/>${attr(rows)}" columns="<uu5json/>${attr([{ header: "", maxWidth: "l", highlighted: true }, { header: "" }])}" hideHeader/>`;
const diagram = (value) => `<UuBml.Draw.Diagram value="<uu5json/>${attr(value)}"/>`;
const section = (header, inner, top = false) =>
  `<Uu5Bricks.Section header="${attrText(header)}"${top ? " headerSeparator headerSeparatorColorScheme=\"blue\"" : ""}>\n${inner}\n</Uu5Bricks.Section>`;
const propsRows = (props) => (props.length ? props.map((p) => [p.name, p.type, p.default, p.desc]) : [["–", "–", "–", "Bez vstupních vlastností."]]);
const renderRows = (render) => (render.length ? render.map((r) => [r.component, r.rule]) : [["–", "Zobrazuje se vždy, bez podmínek."]]);

function entryPage() {
  const rows = routes.map((r) => [r.name, r.uri, r.profiles, r.description]);
  const inner = [
    text(esc(ENTRY.description)),
    text(`<strong>Adresa:</strong> ${esc(ENTRY.url)}`),
    text("<strong>Společné chování:</strong> chráněné routy obaluje ProtectedRoute (bez platného tokenu přesměruje na /login, při nepovoleném profilu ukáže „Nemáte oprávnění“). " +
      "Každé volání backendu posílá Authorization: Bearer &lt;JWT&gt;; odpověď 401 uživatele odhlásí, uuAppErrorMap převádí ErrorMessage na českou hlášku."),
    section("Routes", [diagram(entryDiagram()), table(["Name", "Uri", "Profiles", "Description"], rows)].join("\n")),
  ].join("\n");
  return section(ENTRY.name, inner, true) + "\n";
}

function routesPage() {
  return routes.map((r) => section(r.name, [
    section("Basic Info", keyValue([
      ["Name", r.name], ["Description", r.description], ["User view entrypoint", ENTRY.name],
      ["Uri", r.uri], ["Application profiles", r.profiles], ["Use cases", r.useCases],
      ["Commands", r.commands.length ? r.commands.join(", ") : "–"],
    ])),
    section("Properties (props)", table(["Name", "Type", "Default value", "Description"], propsRows(r.props))),
    section("Component Diagram", diagram(treeDiagram({ name: r.name, lines: [r.uri] }, r.tree))),
    section("Component Render", table(["Název", "Pravidla"], renderRows(r.render))),
  ].join("\n"), true)).join("\n") + "\n";
}

function componentsPage() {
  return components.map((c) => section(c.name, [
    section("Basic Info", keyValue([["Name", c.name], ["Description", c.description], ["Used in", [...usedIn.get(c.name)].join(", ")]])),
    section("Properties (props)", table(["Name", "Type", "Default value", "Description"], propsRows(c.props))),
    section("Component Diagram", diagram(componentDiagram(c))),
    section("Component Render", table(["Název", "Pravidla"], renderRows(c.render))),
  ].join("\n"), true)).join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Markdown dokumentace
// ---------------------------------------------------------------------------
const mdTable = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`)].join("\n");
const mdTree = (nodes, depth = 0) => nodes.map((n) => {
  const name = typeof n === "string" ? n : n.name;
  const note = typeof n === "string" || !n.note ? "" : ` (${n.note})`;
  return `${"  ".repeat(depth)}- ${name}${note}\n${typeof n === "string" ? "" : mdTree(n.children ?? [], depth + 1)}`;
}).join("");

function markdown() {
  const out = [];
  out.push("# Návrh frontendu (routy, komponenty)", "");
  out.push("> Zdroj pro stránky **BIOT DL Application Model – Tým 1 → User view entry points, Routes, Components**.");
  out.push("> Vygenerováno z `docs/tools/build-frontend-docs.mjs` – upravuje se tam a dokument se vygeneruje znovu.", "");
  out.push("## Principy", "");
  out.push("- **React + Vite**, směrování **React Router**; jedna webová aplikace pro provozovatele i game mastery (Application Profiles).");
  out.push("- **Přihlášení:** `user/login` vrátí JWT (12 h), aplikace ho drží v `sessionStorage` (zmizí po zavření karty) a posílá v `Authorization: Bearer`. Odpověď 401 uživatele odhlásí.");
  out.push("- **Oprávnění v UI kopírují backend:** game master místnosti, zařízení a scénář jen čte, hru řídí provozovatel i game master. Skryté tlačítko je jen pohodlí – rozhoduje vždy backend (403).");
  out.push("- **Živý přehled hry:** `game/getCurrent` každé 2 s s `eventsSince` (nejvyšší přijaté `createdAt`); přehled místností a zařízení se obnovuje à 10 s.");
  out.push("- **Chyby:** `uuAppErrorMap` převádí komponenta ErrorMessage na českou hlášku; varování (`gatewayOffline`, `devicesOffline`) se zobrazí u akce.", "");
  out.push("## Vstupní bod", "", `**${ENTRY.name}** – ${ENTRY.description}`, "", `Adresa: ${ENTRY.url}`, "");
  out.push(mdTable(["Routa", "Uri", "Profily", "Popis"], routes.map((r) => [r.name, `\`${r.uri}\``, r.profiles, r.description])), "");
  out.push("Navigace: Login → RoomList → RoomDetail → ScenarioEditor / GameControl; NotFound vede zpět na přehled.", "");
  out.push("## Routy", "");
  for (const r of routes) {
    out.push(`### ${r.name} (\`${r.uri}\`)`, "");
    out.push(r.description, "");
    out.push(`- **Profily:** ${r.profiles}`, `- **Use cases:** ${r.useCases}`, `- **Commandy:** ${r.commands.length ? r.commands.map((c) => `\`${c}\``).join(", ") : "–"}`, "");
    out.push("**Props**", "", mdTable(["Name", "Type", "Default", "Description"], propsRows(r.props)), "");
    out.push("**Komponenty**", "", mdTree(r.tree), "**Pravidla zobrazení**", "", mdTable(["Komponenta", "Pravidlo"], renderRows(r.render)), "");
  }
  out.push("## Komponenty", "");
  out.push(mdTable(["Komponenta", "Popis", "Použito v"], components.map((c) => [c.name, c.description, [...usedIn.get(c.name)].join(", ")])), "");
  for (const c of components) {
    out.push(`### ${c.name}`, "", c.description, "");
    out.push(mdTable(["Prop", "Type", "Default", "Description"], propsRows(c.props)), "");
    if (c.children.length) out.push(`Obsahuje: ${c.children.join(", ")}`, "");
    if (c.render.length) out.push(mdTable(["Část", "Pravidlo"], renderRows(c.render)), "");
  }
  out.push("## Pokrytí commandů", "");
  const allCommands = routes.flatMap((r) => r.commands.map((c) => [c.split(" ")[0], r.name]));
  out.push(mdTable(["Command", "Routa"], allCommands), "");
  return out.join("\n");
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs", "03-application-model", "frontend.md"), markdown() + "\n", "utf8");
const pages = {
  "user-view-entry-points-cela-stranka.txt": entryPage(),
  "routes-cela-stranka.txt": routesPage(),
  "components-cela-stranka.txt": componentsPage(),
};
for (const [file, content] of Object.entries(pages)) {
  for (const m of content.matchAll(/="<uu5json\/>((?:\\.|[^"\\])*)"/g)) JSON.parse(m[1].replace(/\\(.)/g, "$1")); // platný JSON
  fs.writeFileSync(path.join(outDir, file), content, "utf8");
  console.log(`${file}: ${Buffer.byteLength(content)} B, sekcí ${(content.match(/<Uu5Bricks\.Section /g) || []).length}, diagramů ${(content.match(/<UuBml\.Draw\.Diagram/g) || []).length}`);
}
const covered = new Set(routes.flatMap((r) => r.commands.map((c) => c.split(" ")[0])));
console.log(`rout ${routes.length}, komponent ${components.length}, pokrytých commandů webu ${covered.size}`);
