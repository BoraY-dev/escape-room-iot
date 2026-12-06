# Návrh frontendu (routy, komponenty)

> Zdroj pro stránky **BIOT DL Application Model – Tým 1 → User view entry points, Routes, Components**.
> Vygenerováno z `docs/tools/build-frontend-docs.mjs` – upravuje se tam a dokument se vygeneruje znovu.

## Principy

- **React + Vite**, směrování **React Router**; jedna webová aplikace pro provozovatele i game mastery (Application Profiles).
- **Přihlášení:** `user/login` vrátí JWT (12 h), aplikace ho drží v `sessionStorage` (zmizí po zavření karty) a posílá v `Authorization: Bearer`. Odpověď 401 uživatele odhlásí.
- **Oprávnění v UI kopírují backend:** game master místnosti, zařízení a scénář jen čte, hru řídí provozovatel i game master. Skryté tlačítko je jen pohodlí – rozhoduje vždy backend (403).
- **Živý přehled hry:** `game/getCurrent` každé 2 s s `eventsSince` (nejvyšší přijaté `createdAt`); přehled místností a zařízení se obnovuje à 10 s.
- **Chyby:** `uuAppErrorMap` převádí komponenta ErrorMessage na českou hlášku; varování (`gatewayOffline`, `devicesOffline`) se zobrazí u akce.

## Vstupní bod

**Webová aplikace Escape Room** – React aplikace (Vite) pro provozovatele a game mastery. Komunikuje s backendem přes HTTPS (uuCommandy, JWT z user/login). Hráč aplikaci nepoužívá, ovládá jen fyzické předměty v místnosti.

Adresa: https://<adresa frontendu> (nasazení v týdnu 12), lokálně http://localhost:5173

| Routa | Uri | Profily | Popis |
|---|---|---|---|
| Login | `/login` | veřejná (bez přihlášení) | Přihlášení e-mailem a heslem. Po úspěchu uloží JWT (sessionStorage) a údaje o uživateli a přesměruje na původně požadovanou routu, jinak na přehled místností. |
| RoomList | `/` | Operators, GameMasters | Přehled všech místností provozovny se stavem gateway, počtem online zařízení a stavem aktuální hry. Výchozí obrazovka po přihlášení; provozovatel tu zakládá nové místnosti. |
| RoomDetail | `/rooms/:roomId` | Operators, GameMasters (úpravy jen Operators) | Detail místnosti: údaje místnosti, gateway (založení, registrační kód, smazání) a zařízení, která gateway nahlásila, s online stavem a poslední hodnotou. Provozovatel tu zařízení pojmenuje. |
| ScenarioEditor | `/rooms/:roomId/scenario` | Operators (GameMasters jen čtení) | Editor scénáře: časový limit, tlačítko pro nápovědu a hádanky složené z pravidel „když – pak“ (spouštěcí zařízení a událost, podmínka, akce). Každá změna zvýší revizi scénáře a gateway si pravidla stáhne. |
| GameControl | `/rooms/:roomId/game` | Operators, GameMasters | Řízení hry a živý přehled pro game mastera: stav a čas hry, hádanky s ručním vyřešením a vrácením, upozornění (nápověda, vypršení času, offline zařízení) a proud událostí. Data obnovuje dotazem game/getCurrent každé 2 s. |
| NotFound | `*` | všechny | Stránka pro neexistující adresu s odkazem na přehled místností (nebo na přihlášení, není-li uživatel přihlášený). |

Navigace: Login → RoomList → RoomDetail → ScenarioEditor / GameControl; NotFound vede zpět na přehled.

## Routy

### Login (`/login`)

Přihlášení e-mailem a heslem. Po úspěchu uloží JWT (sessionStorage) a údaje o uživateli a přesměruje na původně požadovanou routu, jinak na přehled místností.

- **Profily:** veřejná (bez přihlášení)
- **Use cases:** všechny (předpoklad práce v aplikaci)
- **Commandy:** `user/login`

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| redirectTo | string | "/" | Kam po přihlášení přesměrovat; z query parametru ?redirect, který nastaví ProtectedRoute. |

**Komponenty**

- LoginForm
- ErrorMessage

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| Login | Do not display if: uživatel je přihlášený (platný token) – rovnou přesměruje na redirectTo. |
| LoginForm – tlačítko Přihlásit | Disabled if: prázdný e-mail nebo heslo, nebo probíhá přihlášení. |
| ErrorMessage | Do not display if: poslední pokus nevrátil chybu (invalidCredentials, tooManyRequests). |

### RoomList (`/`)

Přehled všech místností provozovny se stavem gateway, počtem online zařízení a stavem aktuální hry. Výchozí obrazovka po přihlášení; provozovatel tu zakládá nové místnosti.

- **Profily:** Operators, GameMasters
- **Use cases:** US02, US03 (BUC02, BUC05)
- **Commandy:** `room/list (obnovení à 10 s)`, `room/create`

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| page | number | 0 | Index stránky seznamu (query ?page), předává se jako pageInfo.pageIndex. |

**Komponenty**

- AppLayout
  - RoomTile (pro každou místnost)
    - StatusBadge
  - RoomForm
  - ErrorMessage

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| Tlačítko Nová místnost a RoomForm | Do not display if: profil volajícího není Operators. |
| RoomTile – odkaz Scénář | Do not display if: profil není Operators ani GameMasters (route ScenarioEditor je pro game mastera jen ke čtení). |
| RoomTile – odkaz Řízení hry | Disabled if: místnost nemá gateway (hru by nebylo možné spustit). |
| Prázdný stav „Zatím žádná místnost“ | Do not display if: pageInfo.total > 0. |

### RoomDetail (`/rooms/:roomId`)

Detail místnosti: údaje místnosti, gateway (založení, registrační kód, smazání) a zařízení, která gateway nahlásila, s online stavem a poslední hodnotou. Provozovatel tu zařízení pojmenuje.

- **Profily:** Operators, GameMasters (úpravy jen Operators)
- **Use cases:** US01, US02, US03 (BUC01, BUC02)
- **Commandy:** `room/get`, `device/list (obnovení à 10 s)`, `room/update`, `room/delete`, `device/update`, `gateway/create`, `gateway/delete`

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| roomId | string (ObjectId) | – | Id místnosti z URL. Neexistující nebo cizí místnost (roomDoesNotExist) → hláška a odkaz zpět na přehled. |

**Komponenty**

- AppLayout
  - RoomForm
  - GatewayPanel
    - StatusBadge
  - DeviceTable
    - StatusBadge
  - ConfirmDialog
  - ErrorMessage

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| Tlačítka Upravit / Smazat místnost, přejmenování zařízení, Vytvořit / Smazat gateway | Do not display if: profil je GameMasters (jen čtení). |
| Tlačítko Smazat místnost | Disabled if: místnost má gateway (roomHasGateway) nebo běží či je pozastavená hra. |
| GatewayPanel – Vytvořit gateway | Do not display if: místnost už gateway má (i ve stavu pending). |
| GatewayPanel – Smazat gateway | Disabled if: hra running nebo paused (gameInProgress). |
| GatewayPanel – registrační kód | Do not display if: dialog s kódem byl zavřen – kód vrací jen gateway/create a znovu ho získat nelze. |
| DeviceTable | Do not display if: místnost nemá žádná zařízení – místo tabulky návod „připojte node a zaregistrujte gateway“. |

### ScenarioEditor (`/rooms/:roomId/scenario`)

Editor scénáře: časový limit, tlačítko pro nápovědu a hádanky složené z pravidel „když – pak“ (spouštěcí zařízení a událost, podmínka, akce). Každá změna zvýší revizi scénáře a gateway si pravidla stáhne.

- **Profily:** Operators (GameMasters jen čtení)
- **Use cases:** US04, US16 (BUC03)
- **Commandy:** `scenario/get`, `room/get (běžící hra zamyká úpravy)`, `device/list (zařízení pro výběr v pravidlech)`, `scenario/update`, `puzzle/create`, `puzzle/update`, `puzzle/delete`

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| roomId | string (ObjectId) | – | Id místnosti z URL. |

**Komponenty**

- AppLayout
  - ScenarioSettings
  - PuzzleCard (pro každou hádanku)
  - PuzzleEditor
    - RuleEditor (1–10 pravidel)
  - ConfirmDialog
  - ErrorMessage

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| Všechny ovládací prvky úprav (Uložit, Přidat hádanku, Upravit, Smazat) | Do not display if: profil je GameMasters. |
| Všechny ovládací prvky úprav | Disabled if: hra v místnosti running nebo paused (gameInProgress) – zobrazí se hláška „Během hry nelze měnit scénář“. |
| Tlačítko Přidat hádanku | Disabled if: scénář má 50 hádanek (puzzleLimitExceeded). |
| ScenarioSettings – výběr tlačítka pro nápovědu | Disabled if: místnost nemá žádné zařízení typu button. |
| PuzzleEditor – Uložit | Disabled if: chybí název, žádné pravidlo neobsahuje akci „vyřešit“ nebo pravidlo s tilt / temperature nemá podmínku (stejná validace jako backend). |

### GameControl (`/rooms/:roomId/game`)

Řízení hry a živý přehled pro game mastera: stav a čas hry, hádanky s ručním vyřešením a vrácením, upozornění (nápověda, vypršení času, offline zařízení) a proud událostí. Data obnovuje dotazem game/getCurrent každé 2 s.

- **Profily:** Operators, GameMasters
- **Use cases:** US09, US10, US11, US12, US13, US14 (BUC05, BUC06)
- **Commandy:** `game/getCurrent (polling à 2 s s eventsSince)`, `game/reset`, `game/start`, `game/pause`, `game/resume`, `game/stop`, `game/solvePuzzle`, `game/unsolvePuzzle`

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| roomId | string (ObjectId) | – | Id místnosti z URL. |

**Komponenty**

- AppLayout
  - GameControlPanel
  - GameTimer
  - PuzzleStateList
  - AlertList
  - EventFeed
  - ConfirmDialog

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| GameTimer, PuzzleStateList | Do not display if: místnost nemá hru (game null) – místo nich výzva „Připravte místnost tlačítkem Reset“. |
| GameControlPanel – Reset | Disabled if: hra running nebo paused. |
| GameControlPanel – Start | Disabled if: stav hry není ready nebo gateway je offline (gatewayOffline). |
| GameControlPanel – Pauza / Pokračovat | Do not display if: Pauza – stav není running; Pokračovat – stav není paused. |
| GameControlPanel – Ukončit | Disabled if: stav není running ani paused. Před odesláním potvrzení v ConfirmDialog s důvodem. |
| PuzzleStateList – Vyřešit / Vrátit | Do not display if: hra není running ani paused; Vyřešit – hádanka už je vyřešená; Vrátit – hádanka není vyřešená. |
| AlertList – upozornění na nápovědu | Do not display if: žádost o nápovědu je starší než 2 minuty (alertList ji už nevrací). |

### NotFound (`*`)

Stránka pro neexistující adresu s odkazem na přehled místností (nebo na přihlášení, není-li uživatel přihlášený).

- **Profily:** všechny
- **Use cases:** –
- **Commandy:** –

**Props**

| Name | Type | Default | Description |
|---|---|---|---|
| – | – | – | Bez vstupních vlastností. |

**Komponenty**

- AppLayout

**Pravidla zobrazení**

| Komponenta | Pravidlo |
|---|---|
| Odkaz Přehled místností | Do not display if: uživatel není přihlášený (zobrazí se odkaz Přihlásit). |

## Komponenty

| Komponenta | Popis | Použito v |
|---|---|---|
| AppLayout | Rozvržení přihlášené části: horní lišta s názvem aplikace, drobečkovou navigací a uživatelem (jméno, role, Odhlásit). Obsah routy vykreslí pod lištou. | route RoomList, route RoomDetail, route ScenarioEditor, route GameControl, route NotFound |
| ProtectedRoute | Obal rout, které vyžadují přihlášení. Bez platného tokenu (nebo po odpovědi 401) přesměruje na /login?redirect=<aktuální adresa>; při nepovoleném profilu zobrazí „Nemáte oprávnění“. | App (router) |
| LoginForm | Formulář e-mail + heslo. Validuje délky jako backend (e-mail 3–254 znaků, heslo 1–200) a volá user/login. | route Login |
| ErrorMessage | Převede uuAppErrorMap z odpovědi backendu na srozumitelnou českou hlášku (např. roomNameAlreadyExists → „Místnost s tímto názvem už existuje“). Neznámé kódy zobrazí obecně. | route Login, AppLayout, LoginForm, RoomForm, GatewayPanel, PuzzleEditor |
| StatusBadge | Barevný štítek stavu: online / offline / pending pro gateway a zařízení, ready / running / paused / completed / expired / terminated pro hru. | RoomTile, GatewayPanel, DeviceTable |
| RoomTile | Dlaždice místnosti v přehledu: název, stav gateway, počet online zařízení (x / y), stav aktuální hry a odkazy Detail, Scénář a Řízení hry. | AppLayout |
| RoomForm | Dialog pro založení (room/create: název, popis, časový limit) a úpravu místnosti (room/update: název, popis). | AppLayout |
| GatewayPanel | Stav gateway místnosti (pending / active, online, poslední kontakt). Provozovatel tu gateway založí – jednou zobrazí registrační kód s platností 24 h a tlačítkem Kopírovat – nebo ji smaže. | AppLayout |
| DeviceTable | Tabulka zařízení místnosti: název, hwId, typ, online, poslední kontakt a poslední hodnota (např. náklon 12°, 23 °C). Provozovatel přejmenuje zařízení přímo v tabulce (device/update). | AppLayout |
| ScenarioSettings | Nastavení scénáře: časový limit (5–240 min) a tlačítko, kterým hráči žádají o nápovědu (US16). | AppLayout |
| PuzzleCard | Karta hádanky s pravidly převedenými do věty, např. „Když Víko truhly: náklon > 45° → vyřešit, LED zelená: zapnout“. | AppLayout |
| PuzzleEditor | Dialog pro vytvoření a úpravu hádanky (puzzle/create, puzzle/update): název, poznámka pro game mastera, pořadí a 1–10 pravidel. | AppLayout |
| RuleEditor | Jedno pravidlo „když – pak“: spouštěcí zařízení (jen vstupy) a jeho událost, podmínka (operátor a hodnota) a 1–5 akcí (vyřešit hádanku, nastavit LED zapnout / vypnout / blikat). | PuzzleEditor |
| GameControlPanel | Ovládání hry podle stavu: Reset, Start, Pauza / Pokračovat, Ukončit. Varování z odpovědi (gatewayOffline, devicesOffline) zobrazí u tlačítek. | AppLayout |
| GameTimer | Uplynulý a zbývající čas hry. Mezi dotazy (2 s) dopočítává čas lokálně každou sekundu z remainingSec; při pauze stojí, poslední minuta se zvýrazní. | AppLayout |
| PuzzleStateList | Seznam hádanek hry se stavem, časem vyřešení a tím, kdo hádanku vyřešil (gateway / ručně). Game master tu hádanku ručně vyřeší (s volbou „provést akce“, např. rozsvítit LED) nebo vrátí. | AppLayout |
| AlertList | Upozornění pro game mastera: žádost o nápovědu (2 minuty od stisku), vypršení času, offline gateway a offline zařízení (US12, US13). Nová žádost o nápovědu se zvýrazní zvukem a barvou. | AppLayout |
| EventFeed | Proud událostí hry od nejnovější: události zařízení, vyřešení hádanek, zásahy game mastera a systémové události. Nové události připojuje podle eventsSince (nejvyšší přijaté createdAt). | AppLayout |
| ConfirmDialog | Potvrzení nevratné akce (smazání místnosti, gateway nebo hádanky, ukončení hry), volitelně s polem pro důvod (game/stop reason). | AppLayout, GatewayPanel, GameControlPanel |

### AppLayout

Rozvržení přihlášené části: horní lišta s názvem aplikace, drobečkovou navigací a uživatelem (jméno, role, Odhlásit). Obsah routy vykreslí pod lištou.

| Prop | Type | Default | Description |
|---|---|---|---|
| title | string | – | Nadpis obrazovky. |
| breadcrumbs | array of { label, to } | [] | Drobečková navigace, např. Místnosti › Pirátská kajuta › Řízení hry. |
| children | node | – | Obsah routy. |

| Část | Pravidlo |
|---|---|
| Uživatel a Odhlásit | Do not display if: uživatel není přihlášený (route NotFound bez přihlášení). |

### ProtectedRoute

Obal rout, které vyžadují přihlášení. Bez platného tokenu (nebo po odpovědi 401) přesměruje na /login?redirect=<aktuální adresa>; při nepovoleném profilu zobrazí „Nemáte oprávnění“.

| Prop | Type | Default | Description |
|---|---|---|---|
| profiles | array of string | ["Operators", "GameMasters"] | Profily, které smí routu otevřít. |
| children | node | – | Chráněná routa. |

| Část | Pravidlo |
|---|---|
| children | Do not display if: chybí platný token nebo profil uživatele není v profiles. |

### LoginForm

Formulář e-mail + heslo. Validuje délky jako backend (e-mail 3–254 znaků, heslo 1–200) a volá user/login.

| Prop | Type | Default | Description |
|---|---|---|---|
| onSubmit | func({ email, password }) | – | Odeslání přihlášení. |
| loading | bool | false | Probíhá přihlášení. |
| error | object \| null | null | uuAppErrorMap poslední chyby. |

Obsahuje: ErrorMessage

| Část | Pravidlo |
|---|---|
| Tlačítko Přihlásit | Disabled if: loading nebo prázdný e-mail či heslo. |

### ErrorMessage

Převede uuAppErrorMap z odpovědi backendu na srozumitelnou českou hlášku (např. roomNameAlreadyExists → „Místnost s tímto názvem už existuje“). Neznámé kódy zobrazí obecně.

| Prop | Type | Default | Description |
|---|---|---|---|
| errorMap | object \| null | null | uuAppErrorMap z odpovědi. |
| onClose | func | – | Zavření hlášky. |

| Část | Pravidlo |
|---|---|
| ErrorMessage | Do not display if: errorMap neobsahuje žádnou položku typu error ani warning. |

### StatusBadge

Barevný štítek stavu: online / offline / pending pro gateway a zařízení, ready / running / paused / completed / expired / terminated pro hru.

| Prop | Type | Default | Description |
|---|---|---|---|
| status | string | – | Stav (online, offline, pending, ready, running, paused, completed, expired, terminated). |
| label | string | podle status | Vlastní text štítku. |

### RoomTile

Dlaždice místnosti v přehledu: název, stav gateway, počet online zařízení (x / y), stav aktuální hry a odkazy Detail, Scénář a Řízení hry.

| Prop | Type | Default | Description |
|---|---|---|---|
| room | object (položka room/list) | – | Místnost s gateway, deviceSummary a currentGameState. |

Obsahuje: StatusBadge

| Část | Pravidlo |
|---|---|
| Odkaz Řízení hry | Disabled if: room.gateway je null. |

### RoomForm

Dialog pro založení (room/create: název, popis, časový limit) a úpravu místnosti (room/update: název, popis).

| Prop | Type | Default | Description |
|---|---|---|---|
| room | object \| null | null | Upravovaná místnost; null = nová. |
| open | bool | false | Dialog je otevřený. |
| onSave | func(dtoIn) | – | Uložení. |
| onCancel | func | – | Zavření bez uložení. |

Obsahuje: ErrorMessage

| Část | Pravidlo |
|---|---|
| Pole Časový limit | Do not display if: room není null (limit se mění ve scénáři). |
| Tlačítko Uložit | Disabled if: název je prázdný nebo delší než 100 znaků. |

### GatewayPanel

Stav gateway místnosti (pending / active, online, poslední kontakt). Provozovatel tu gateway založí – jednou zobrazí registrační kód s platností 24 h a tlačítkem Kopírovat – nebo ji smaže.

| Prop | Type | Default | Description |
|---|---|---|---|
| roomId | string | – | Místnost. |
| gateway | object \| null | null | Gateway z room/get. |
| canEdit | bool | false | Profil Operators. |
| gameInProgress | bool | false | Hra running nebo paused. |
| onChange | func | – | Po založení / smazání znovu načte místnost. |

Obsahuje: StatusBadge, ConfirmDialog, ErrorMessage

| Část | Pravidlo |
|---|---|
| Vytvořit gateway | Do not display if: gateway není null nebo !canEdit. |
| Smazat gateway | Disabled if: gameInProgress. Do not display if: !canEdit. |

### DeviceTable

Tabulka zařízení místnosti: název, hwId, typ, online, poslední kontakt a poslední hodnota (např. náklon 12°, 23 °C). Provozovatel přejmenuje zařízení přímo v tabulce (device/update).

| Prop | Type | Default | Description |
|---|---|---|---|
| devices | array (itemList z device/list) | [] | Zařízení. |
| canEdit | bool | false | Profil Operators. |
| onRename | func(id, name) | – | Přejmenování. |

Obsahuje: StatusBadge

| Část | Pravidlo |
|---|---|
| Ikona úpravy názvu | Do not display if: !canEdit. |

### ScenarioSettings

Nastavení scénáře: časový limit (5–240 min) a tlačítko, kterým hráči žádají o nápovědu (US16).

| Prop | Type | Default | Description |
|---|---|---|---|
| scenario | object (scenario/get) | – | Scénář. |
| buttons | array of device | [] | Zařízení typu button pro výběr. |
| readOnly | bool | false | GameMasters nebo běžící hra. |
| onSave | func(dtoIn) | – | scenario/update. |

| Část | Pravidlo |
|---|---|
| Uložit | Do not display if: readOnly. |

### PuzzleCard

Karta hádanky s pravidly převedenými do věty, např. „Když Víko truhly: náklon > 45° → vyřešit, LED zelená: zapnout“.

| Prop | Type | Default | Description |
|---|---|---|---|
| puzzle | object (puzzle) | – | Hádanka s ruleList. |
| devicesById | object | {} | Mapa deviceId → zařízení pro názvy v textu pravidel. |
| readOnly | bool | false | Bez úprav. |
| onEdit | func | – | Otevře PuzzleEditor. |
| onDelete | func | – | puzzle/delete po potvrzení. |

| Část | Pravidlo |
|---|---|
| Upravit / Smazat | Do not display if: readOnly. |

### PuzzleEditor

Dialog pro vytvoření a úpravu hádanky (puzzle/create, puzzle/update): název, poznámka pro game mastera, pořadí a 1–10 pravidel.

| Prop | Type | Default | Description |
|---|---|---|---|
| puzzle | object \| null | null | Upravovaná hádanka; null = nová. |
| devices | array of device | [] | Zařízení místnosti. |
| open | bool | false | Dialog je otevřený. |
| onSave | func(dtoIn) | – | Uložení. |
| onCancel | func | – | Zavření. |

Obsahuje: RuleEditor, ErrorMessage

| Část | Pravidlo |
|---|---|
| Přidat pravidlo | Disabled if: hádanka má 10 pravidel. |
| Uložit | Disabled if: žádné pravidlo nemá akci „vyřešit“ nebo některé pravidlo není úplné. |

### RuleEditor

Jedno pravidlo „když – pak“: spouštěcí zařízení (jen vstupy) a jeho událost, podmínka (operátor a hodnota) a 1–5 akcí (vyřešit hádanku, nastavit LED zapnout / vypnout / blikat).

| Prop | Type | Default | Description |
|---|---|---|---|
| rule | object (ruleType) | – | Pravidlo. |
| devices | array of device | [] | Zařízení místnosti. |
| onChange | func(rule) | – | Změna pravidla. |
| onRemove | func | – | Odebrání pravidla. |

| Část | Pravidlo |
|---|---|
| Výběr události | Do not display if: není vybrané spouštěcí zařízení. Nabízí jen události typu zařízení (tlačítko: stisk; akcelerometr: náklon, pohyb; teploměr: teplota). |
| Podmínka | Do not display if: událost je stisk nebo pohyb. |
| Výběr LED a stavu akce | Do not display if: typ akce není „nastavit LED“. |

### GameControlPanel

Ovládání hry podle stavu: Reset, Start, Pauza / Pokračovat, Ukončit. Varování z odpovědi (gatewayOffline, devicesOffline) zobrazí u tlačítek.

| Prop | Type | Default | Description |
|---|---|---|---|
| game | object \| null | null | Hra z game/getCurrent. |
| gatewayOnline | bool | false | Gateway online (alert gatewayOffline chybí). |
| onCommand | func(name, dtoIn) | – | Zavolá game/reset, start, pause, resume nebo stop. |

Obsahuje: ConfirmDialog

| Část | Pravidlo |
|---|---|
| Start | Disabled if: game.state není ready nebo !gatewayOnline. |
| Reset | Disabled if: game.state je running nebo paused. |

### GameTimer

Uplynulý a zbývající čas hry. Mezi dotazy (2 s) dopočítává čas lokálně každou sekundu z remainingSec; při pauze stojí, poslední minuta se zvýrazní.

| Prop | Type | Default | Description |
|---|---|---|---|
| game | object | – | Hra (elapsedSec, remainingSec, state). |

| Část | Pravidlo |
|---|---|
| GameTimer | Do not display if: game je null nebo state je ready. |

### PuzzleStateList

Seznam hádanek hry se stavem, časem vyřešení a tím, kdo hádanku vyřešil (gateway / ručně). Game master tu hádanku ručně vyřeší (s volbou „provést akce“, např. rozsvítit LED) nebo vrátí.

| Prop | Type | Default | Description |
|---|---|---|---|
| puzzleStateList | array | [] | Hádanky hry. |
| gameState | string | – | Stav hry. |
| onSolve | func(puzzleId, runActions) | – | game/solvePuzzle. |
| onUnsolve | func(puzzleId) | – | game/unsolvePuzzle. |

| Část | Pravidlo |
|---|---|
| Vyřešit / Vrátit | Do not display if: gameState není running ani paused. |

### AlertList

Upozornění pro game mastera: žádost o nápovědu (2 minuty od stisku), vypršení času, offline gateway a offline zařízení (US12, US13). Nová žádost o nápovědu se zvýrazní zvukem a barvou.

| Prop | Type | Default | Description |
|---|---|---|---|
| alertList | array | [] | alertList z game/getCurrent. |
| devicesById | object | {} | Názvy zařízení k upozorněním deviceOffline. |

| Část | Pravidlo |
|---|---|
| AlertList | Do not display if: alertList je prázdný. |

### EventFeed

Proud událostí hry od nejnovější: události zařízení, vyřešení hádanek, zásahy game mastera a systémové události. Nové události připojuje podle eventsSince (nejvyšší přijaté createdAt).

| Prop | Type | Default | Description |
|---|---|---|---|
| eventList | array | [] | Nashromážděné události. |
| maxItems | number | 50 | Kolik událostí zobrazit. |

### ConfirmDialog

Potvrzení nevratné akce (smazání místnosti, gateway nebo hádanky, ukončení hry), volitelně s polem pro důvod (game/stop reason).

| Prop | Type | Default | Description |
|---|---|---|---|
| open | bool | false | Dialog je otevřený. |
| title | string | – | Nadpis. |
| message | string | – | Text potvrzení. |
| withReason | bool | false | Zobrazit pole Důvod (max. 500 znaků). |
| onConfirm | func(reason?) | – | Potvrzení. |
| onCancel | func | – | Zrušení. |

| Část | Pravidlo |
|---|---|
| Pole Důvod | Do not display if: !withReason. |

## Pokrytí commandů

| Command | Routa |
|---|---|
| user/login | Login |
| room/list | RoomList |
| room/create | RoomList |
| room/get | RoomDetail |
| device/list | RoomDetail |
| room/update | RoomDetail |
| room/delete | RoomDetail |
| device/update | RoomDetail |
| gateway/create | RoomDetail |
| gateway/delete | RoomDetail |
| scenario/get | ScenarioEditor |
| room/get | ScenarioEditor |
| device/list | ScenarioEditor |
| scenario/update | ScenarioEditor |
| puzzle/create | ScenarioEditor |
| puzzle/update | ScenarioEditor |
| puzzle/delete | ScenarioEditor |
| game/getCurrent | GameControl |
| game/reset | GameControl |
| game/start | GameControl |
| game/pause | GameControl |
| game/resume | GameControl |
| game/stop | GameControl |
| game/solvePuzzle | GameControl |
| game/unsolvePuzzle | GameControl |

