// Převede chybu z backendu (uuAppErrorMap) na srozumitelnou českou hlášku.
//   <ErrorMessage error={action.error} onClose={action.clear} />      chyba (ApiError)
//   <ErrorMessage warnings={action.warnings} />                       varování z dtoOut (např. gatewayOffline)
// Neznámý kód zobrazí s anglickou zprávou z backendu. Nové kódy stačí doplnit do MESSAGES.

const MESSAGES = {
  networkError: "Server není dostupný. Zkontrolujte připojení (nasazený backend se po nečinnosti probouzí až minutu).",
  invalidCredentials: "Neplatný e-mail nebo heslo.",
  tooManyRequests: "Příliš mnoho pokusů, zkuste to za chvíli znovu.",
  userNotAuthenticated: "Přihlášení vypršelo, přihlaste se znovu.",
  userNotAuthorized: "K této akci nemáte oprávnění.",
  invalidDtoIn: "Zadané údaje nejsou platné.",
  roomDoesNotExist: "Místnost neexistuje.",
  roomNameAlreadyExists: "Místnost s tímto názvem už existuje.",
  roomLimitExceeded: "Provozovna má maximální počet místností (50).",
  roomHasGateway: "Místnost má gateway – nejdřív ji smažte.",
  gameInProgress: "V místnosti probíhá hra, změny teď nejsou možné.",
  deviceDoesNotExist: "Zařízení neexistuje.",
  deviceNameAlreadyExists: "Jiné zařízení v místnosti už má tento název.",
  deviceTypeMismatch: "Vybrané zařízení nemá správný typ.",
  gatewayDoesNotExist: "Gateway neexistuje.",
  scenarioDoesNotExist: "Místnost nemá scénář.",
  puzzleDoesNotExist: "Hádanka neexistuje.",
  puzzleLimitExceeded: "Scénář má maximální počet hádanek (50).",
  eventTypeNotSupported: "Zařízení tuto událost nepodporuje.",
  invalidCondition: "Podmínka je povinná u náklonu a teploty, u stisku a pohybu se nezadává.",
  puzzleCannotBeSolved: "Aspoň jedno pravidlo musí obsahovat akci „vyřešit hádanku“.",
  gameDoesNotExist: "Místnost nemá hru – nejdřív ji připravte tlačítkem Reset.",
  invalidGameState: "V tomto stavu hry akce není možná.",
  scenarioHasNoPuzzles: "Scénář nemá žádné hádanky.",
  scenarioChanged: "Scénář se od resetu změnil – resetujte místnost znovu.",
  gatewayOffline: "Gateway je offline.",
  puzzleNotInGame: "Hádanka není součástí hry.",
  puzzleAlreadySolved: "Hádanka už je vyřešená.",
  puzzleNotSolved: "Hádanka není vyřešená.",
  // varování
  devicesOffline: "Některá zařízení jsou offline.",
};
const IGNORED_WARNINGS = ["unsupportedKeys"];

function entries(map, type) {
  return Object.entries(map ?? {})
    .filter(([key, v]) => v.type === type && !IGNORED_WARNINGS.includes(key.split("/").pop()))
    .map(([key, v]) => {
      const code = key.split("/").pop();
      return { code, text: MESSAGES[code] ?? v.message ?? code };
    });
}

export default function ErrorMessage({ error, warnings, onClose }) {
  const items = [
    ...entries(error?.uuAppErrorMap, "error").map((i) => ({ ...i, kind: "error" })),
    ...entries(warnings, "warning").map((i) => ({ ...i, kind: "warning" })),
  ];
  if (error && !items.length) items.push({ code: "unknown", text: error.message || "Neočekávaná chyba.", kind: "error" });
  if (!items.length) return null;
  return (
    <div className={`alert alert-${items.some((i) => i.kind === "error") ? "error" : "warning"}`} role="alert">
      <ul>{items.map((i) => <li key={i.code}>{i.text}</li>)}</ul>
      {onClose && <button className="link" onClick={onClose} aria-label="Zavřít">×</button>}
    </div>
  );
}
