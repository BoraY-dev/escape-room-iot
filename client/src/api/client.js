// Volání uuCommandů backendu (docs/03-application-model/command-list-webapp.md).
// GET commandy posílají dtoIn v query stringu, ostatní jako JSON v těle. Token přidá automaticky.
//
//   const rooms = await api.get("room/list", { pageInfo: { pageSize: 50 } });
//   const room  = await api.post("room/create", { name: "Pirátská kajuta" });
//
// Chyba vyhodí ApiError s uuAppErrorMap (zobrazí ji komponenta ErrorMessage). dtoOut úspěšného volání
// obsahuje i varování v uuAppErrorMap (např. gatewayOffline).

export const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/+$/, "");

let getToken = () => null;
let onUnauthorized = () => {};

// Napojení na přihlášení (AuthProvider): odkud vzít token a co udělat při 401
export function configureApi({ tokenProvider, unauthorizedHandler }) {
  getToken = tokenProvider;
  onUnauthorized = unauthorizedHandler;
}

export class ApiError extends Error {
  constructor(status, uuAppErrorMap, message) {
    super(message ?? `HTTP ${status}`);
    this.status = status;
    this.uuAppErrorMap = uuAppErrorMap ?? {};
  }

  // krátké kódy chyb, např. ["roomNameAlreadyExists"]
  get codes() {
    return Object.entries(this.uuAppErrorMap).filter(([, v]) => v.type === "error").map(([k]) => k.split("/").pop());
  }

  has(code) {
    return this.codes.includes(code);
  }
}

// { pageInfo: { pageSize: 50 } } → pageInfo[pageSize]=50
function toQuery(dtoIn, prefix = "") {
  const parts = [];
  for (const [key, value] of Object.entries(dtoIn ?? {})) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof value === "object" && !(value instanceof Date)) parts.push(toQuery(value, name));
    else parts.push(`${encodeURIComponent(name)}=${encodeURIComponent(value instanceof Date ? value.toISOString() : value)}`);
  }
  return parts.filter(Boolean).join("&");
}

async function call(method, command, dtoIn) {
  const token = getToken();
  const query = method === "GET" ? toQuery(dtoIn) : "";
  let res;
  try {
    res = await fetch(`${API_URL}/${command}${query ? `?${query}` : ""}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(method !== "GET" && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: method === "GET" ? undefined : JSON.stringify(dtoIn ?? {}),
    });
  } catch {
    // backend nedostupný (nebo se probouzí – free Render usíná po 15 min)
    throw new ApiError(0, { "client/networkError": { type: "error", message: "Server is not reachable." } });
  }
  let body = {};
  try {
    body = await res.json();
  } catch {
    // odpověď bez JSON (např. HTML chybová stránka)
  }
  if (res.status === 401 && token) onUnauthorized(); // vypršelý nebo neplatný token → odhlásit
  if (!res.ok) throw new ApiError(res.status, body.uuAppErrorMap, body.uuAppErrorMap ? undefined : `HTTP ${res.status}`);
  return body;
}

export const api = {
  get: (command, dtoIn) => call("GET", command, dtoIn),
  post: (command, dtoIn) => call("POST", command, dtoIn),
};
