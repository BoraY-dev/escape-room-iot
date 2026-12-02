# Frontend – Escape Room IoT

React 18 + Vite + React Router 6. Návrh (routy, komponenty, props, pravidla zobrazení) je v
[`docs/03-application-model/frontend.md`](../docs/03-application-model/frontend.md) – **to je zadání**, podle něj stavíme.

## Spuštění proti lokálnímu backendu

Dva terminály (PowerShell):

```powershell
cd server; npm install; npm run dev:memory    # backend na http://localhost:3000, databáze v paměti + demo data
cd client; npm install; npm run dev           # frontend na http://localhost:5173
```

- Demo účty: `operator@demo.local` (provozovatel) a `gamemaster@demo.local` (game master), heslo `demo-heslo-123`.
- Demo data: „Demo místnost“ se simulovanou gateway (online, 7 zařízení, 3 hádanky) a „Prázdná místnost“ bez gateway.
- Po restartu backendu se odhlaste a přihlaste znovu (databáze v paměti je nová).
- Proti nasazenému backendu: vytvořte `client/.env` podle `.env.example` s
  `VITE_API_URL=https://escape-room-iot-api.onrender.com` (po nečinnosti se probouzí až minutu).

## Struktura

```
src/
├── main.jsx              # BrowserRouter + AuthProvider
├── App.jsx               # 6 rout podle frontend.md
├── styles.css            # společné styly (třídy viz komentář nahoře v souboru)
├── api/client.js         # api.get / api.post, token, ApiError s uuAppErrorMap, 401 → odhlášení
├── auth/                 # AuthContext (useAuth), ProtectedRoute
├── hooks/                # usePolling (načítání + obnovování), useAction (tlačítka, formuláře)
├── components/           # sdílené: AppLayout, StatusBadge, ErrorMessage, ConfirmDialog, LoginForm
│                         # + komponenty rout (RoomTile, PuzzleEditor, GameTimer …) – jeden soubor = jedna komponenta
└── routes/               # Login, RoomList, RoomDetail, ScenarioEditor, GameControl, NotFound
```

## Jak psát routu (vzor)

```jsx
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import useAction from "../hooks/useAction.js";
import { useAuth } from "../auth/AuthContext.jsx";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";

export default function RoomDetail() {
  const { roomId } = useParams();
  const { isOperator } = useAuth();                       // pravidla zobrazení podle profilu
  const room = usePolling(() => api.get("room/get", { id: roomId }), 0, [roomId]);          // jednou
  const devices = usePolling(() => api.get("device/list", { roomId }), 10_000, [roomId]);   // à 10 s
  const update = useAction((dtoIn) => api.post("room/update", dtoIn));

  async function save(values) {
    if (await update.run({ id: roomId, ...values })) room.reload();   // run vrátí dtoOut, při chybě null
  }

  return (
    <AppLayout title={room.data?.name} breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: room.data?.name }]}>
      <ErrorMessage error={room.error ?? update.error} warnings={update.warnings} onClose={update.clear} />
      {isOperator && <button className="primary" disabled={update.running} onClick={() => save({ name: "…" })}>Uložit</button>}
    </AppLayout>
  );
}
```

- **Commandy** volejte přes `api.get("room/list", dtoIn)` / `api.post("room/create", dtoIn)` – názvy a dtoIn přesně podle Command Listu (`docs/03-application-model/`).
- **Chyby** se zobrazují jen přes `ErrorMessage`; nový kód chyby doplňte do `MESSAGES` v `ErrorMessage.jsx`.
- **Oprávnění** – `useAuth()` vrací `isOperator`; game master (GameMasters) místnosti a scénář jen čte.
  Backend oprávnění kontroluje stejně, skrývání v UI je jen pro pohodlí.
- Kostry rout zatím používají dočasný `Placeholder` – po dokončení routy ho odstraňte.

## Práce v týmu

| Větev | Vlastník | Obsah |
|---|---|---|
| `fe-rooms` | Vítek | RoomList (RoomTile, RoomForm), RoomDetail (GatewayPanel, DeviceTable) |
| `fe-scenario` | Vítek | ScenarioEditor (ScenarioSettings, PuzzleCard, PuzzleEditor, RuleEditor) |
| `fe-game` | Lukáš | GameControl (GameControlPanel, GameTimer, PuzzleStateList, AlertList, EventFeed) |

```powershell
git checkout main; git pull
git checkout -b fe-rooms          # nová větev z aktuálního main
# … práce, malé commity …
git push -u origin fe-rooms       # pak na GitHubu Pull request do main
```

Sdílené soubory (`api/`, `auth/`, `hooks/`, sdílené komponenty, `styles.css`) měňte jen malými změnami
a napište to do PR – používají je všichni.

**Hotovo (Definition of Done) pro routu:** funguje proti `npm run dev:memory` s oběma demo účty, dodržuje
pravidla zobrazení z `frontend.md`, `npm run build` projde, v konzoli prohlížeče nejsou chyby, PR zkontroloval
někdo další z týmu.
