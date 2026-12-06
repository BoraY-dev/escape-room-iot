# GameControl — milník 10

Implementace pro větev `fe-game`, základ `main` commit
`5272a55ba27a58f3150b8a27194d9d7acd5c0ee2`.

## Implementováno

- `GameControlPanel`: Reset, Start, Pauza, Pokračovat a Ukončit s potvrzením a nepovinným důvodem.
- `GameTimer`: lokální dopočet mezi aktualizacemi, zastavení při pauze a po konci hry, zvýraznění poslední minuty.
- `PuzzleStateList`: stav, čas a původ vyřešení; Vyřešit s volbou provedení akcí, Vrátit.
- `AlertList`: nápověda, vypršení času, offline gateway a zařízení. Zvuk si obsluha zapne kliknutím (pravidla prohlížeče); každá nová žádost zazní jednou, opakovaný polling ji znovu nepřehrává.
- `EventFeed`: posledních 50 událostí od nejnovější, deduplikace podle ID, cursor `eventsSince` podle nejvyššího `createdAt`. Po nové hře se historie i cursor obnoví.
- Obě role mohou řídit hru, stejně jako v návrhu a backendu. Tato obrazovka nenabízí úpravu místností nebo scénáře.
- Načítání `game/getCurrent` každé 2 s přes `usePolling`, doplňující `room/get` pro název a stav gateway; `device/list` každých 10 s pro názvy zařízení.
- API commandy používají `useAction`; chyby a varování sdílený `ErrorMessage`. Po dobu commandu a následného načtení jsou ovladače blokované.
- Při selhání načítání se zachovají poslední údaje a ovládání se zablokuje. Síťová/serverová chyba zobrazí čas posledního načtení a upozornění oddělené od offline gateway. Čas je označen jako orientační; úspěšný polling stav obnoví.

Sdílené `api/`, `auth/`, `hooks/`, `styles.css`, `AppLayout`, `StatusBadge`, `ErrorMessage` a `ConfirmDialog` se nemění. Nové styly jsou pouze v `routes/GameControl.css`. Backend ani návrhová dokumentace se nemění.

## Spuštění a ruční kontrola


```sh
cd server
npm install
npm run dev:memory
```

```sh
cd client
npm install
npm run dev
```

Přihlas se nejprve jako `operator@demo.local`, potom zopakuj kontrolu jako `gamemaster@demo.local` (heslo v README).
Dokud je přehled místností pouze kostra, ID demo místnosti je vidět v načtených datech (`itemList`). Otevři `/rooms/<id>/game`.


Z kořene repozitáře:

```sh
node --test client/test/game.test.js
npm run build --prefix client
```

