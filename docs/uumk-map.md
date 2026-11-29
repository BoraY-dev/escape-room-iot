# Mapa dokumentace v uuManagementKit

Odevzdávaná dokumentace je v uuManagementKit (kurz BIOT, Tým 1). Zdrojové texty jsou v `docs/`.
Každý dokument má „Main page“ a podstránky (dropdown u názvu stránky).
Stav k 22. 11. 2026.

## BIOT DL Business Requests – Tým 1 (`01-business-request.md`)

| Stránka | Obsah | Stav |
|---|---|---|
| Main page | Vision + diagram, User Stories US01–US19, rozsah MVP | ✅ |
| Dictionary | Room, Puzzle, Game | ✅ |
| Context | kontext aplikace | ❌ prázdné |
| User story | detail US01–US04 (Why / Goal / Context / Initial situation) | ⚠️ chybí Scenario a Diagram |

## BIOT DL Business Model – Tým 1 (`02-business-model.md`)

| Stránka | Obsah | Stav |
|---|---|---|
| Main page | Overview (A4), životní cyklus hry | ✅ |
| Processes | Process Diagram, Process–Products, BUC List Diagram | ❌ šablona |
| Business actors | tabulka aktérů + diagram | ✅ |
| Products | Product Overview (diagram vazeb + tabulka) | ✅; ⚠️ „Product Name / Attributes“ připraveno v `02-business-model.md`, vložit |
| Business use cases | BUC List + BUC01–BUC10 na jedné stránce dle šablony | ✅ |

Připomínka vyučujícího (25. 10.): aktéry, produkty a BUC převést do podstránek;
**statistiky nejsou produkt**, ale BUC → **opraveno 2. 11.** (BUC10 Zobrazení statistik), odpověď pod komentářem.

Odchylky od `02-business-model.md` v uuMK: na Main page zůstaly původní diagramy týmu;
kardinality v diagramu produktů vyjadřují typy čar; Data binding je zatím text (pole ještě nejsou navržená).

## BIOT DL Application Model – Tým 1 (`03-application-model.md`)

| Stránka | Obsah | Milník | Stav |
|---|---|---|---|
| Main page | Application Description (node, gateway, cloud, profily, toky dat, zabezpečení), Application Topology | – | ✅ |
| Application Profiles | Role Profiles (Operators, GameMasters, Gateways), Role Group Profiles, matice oprávnění vč. `user/login` | 6 | ✅ (aktualizováno 19. 11.) |
| Persistence Layer | Schema Diagram, Schema, Limit List, DAO Method List | 6 | ✅ (19. 11.: `lastValue.occurredAt`) |
| Command List | uuCommand (Basic Info + algoritmus): `user/login`, 20 commandů webové aplikace (room, device, scenario, puzzle, game), 9 commandů gateway | 6 | ⚠️ 22. 11.: webové commandy na stránce chyběly – vložit celou stránku `command-list-cela-stranka.txt` |
| User view entry points | vstupní bod Webová aplikace: diagram navigace a tabulka 6 rout | 9 | ⚠️ připraveno (`frontend.md`), vložit `user-view-entry-points-cela-stranka.txt` |
| Routes | 6 rout: Basic Info, props, Component Diagram (uuDraw), Component Render | 9 | ⚠️ připraveno, vložit `routes-cela-stranka.txt` |
| Components | 19 komponent: Basic Info, props, Component Diagram (uuDraw), Component Render | 9 | ⚠️ připraveno, vložit `components-cela-stranka.txt` |
| IoT Gateway | Node-RED flow, downsampling, fronta, retence; diagramy v uuDraw (struktura flow, 3 sekvenční) | 7 | ⚠️ 22. 11.: doplněna kap. 10a (rozšíření) – vložit znovu `iot-gateway-cela-stranka.txt` |
| IoT Node | hardware podle skutečného prototypu (19. 11.), firmware, formát zpráv; diagramy v uuDraw (zapojení, DHT11, tlačítka, LED, topologie, smyčka firmwaru) | 7 | ⚠️ 22. 11.: firmware 1.1 a protokol kap. 9 (rozšíření) – vložit znovu `iot-node-cela-stranka.txt` |

## Co zbývá doplnit

1. Business Requests → Context.
2. Business Requests → User story: Scenario a Diagram u US01–US04.
3. Business Model → Processes: procesní diagram.
4. Business Model → Products: atributy produktů („Product Name / Attributes“) *(týden 6)*.
5. Application Model → Application Profiles, Persistence Layer, Command List *(týden 6)*.
6. Application Model → User view entry points, Routes, Components *(týden 9)*.

## Tipy k editaci uuMK (ověřeno 2. 11. 2026)

- **Upravit** → klik na sekci → ⋮ → **„Editovat uu5String“** otevře zdroj sekce; uložení stránky: **„Ukončit úpravy“**.
- Použitelné komponenty: `Uu5Bricks.Section`, `Uu5RichTextBricks.Block uu5String="<uu5string/>…"`,
  `Uu5TilesBricks.Table` (`data`/`columns` jako `<uu5json/>`, buňky mohou být uu5string),
  `UuApp.DesignKit.BusinessScenario` (kroky), `UuBml.Draw.Diagram`.
- `Uu5Bricks.P` **neexistuje** – rozbije načtení komponenty.
- Nadpis první sekce se přes uu5String nepropíše – přepsat přímo v editoru.
- V číslovaných seznamech uuMK skrývá čísla – psát je ručně.
- Editor diagramů: **Escape zavře celý editor** – průběžně ukládat (Save). Popisek spojnice: pravý klik → Add label.
- Mazání komponenty se nedá vrátit („Komponentu nelze obnovit“).
