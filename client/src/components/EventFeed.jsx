import { formatTime } from "../game/format.js";

const TYPES = { deviceEvent: "Událost zařízení", puzzleSolved: "Hádanka vyřešena", hintRequested: "Žádost o nápovědu", roomReset: "Místnost připravena", gameStarted: "Hra spuštěna", gamePaused: "Hra pozastavena", gameResumed: "Hra pokračuje", gameCompleted: "Hra dokončena", gameExpired: "Čas vypršel", gameTerminated: "Hra ukončena", puzzleSolvedManually: "Hádanka vyřešena ručně", puzzleUnsolved: "Hádanka vrácena" };
const SOURCES = { gateway: "gateway", user: "game master / provozovatel", system: "systém" };
const EVENTS = { press: "stisk", tilt: "náklon", move: "pohyb", temperature: "teplota" };

export default function EventFeed({ eventList = [], maxItems = 50, puzzlesById = {} }) {
  return (
    <section className="card" aria-labelledby="events-title">
      <h2 id="events-title">Události hry</h2>
      {!eventList.length ? <p className="muted">Zatím žádné události.</p> : <ol className="game-events">
        {eventList.slice(0, maxItems).map((event) => <li key={event.id}>
          <time dateTime={event.occurredAt}>{formatTime(event.occurredAt)}</time>
          <div><strong>{TYPES[event.type] ?? event.type}</strong>
            {event.puzzleId && <span> — {puzzlesById[event.puzzleId]?.name ?? event.puzzleId}</span>}
            {event.deviceName && <span> — {event.deviceName}</span>}
            {event.value != null && <div className="muted">{typeof event.value === "object"
              ? event.value.reason ?? [EVENTS[event.value.event] ?? event.value.event, event.value.value].filter((v) => v != null).join(": ")
              : String(event.value)}</div>}
            <div className="muted">{SOURCES[event.source] ?? event.source}</div>
          </div>
        </li>)}
      </ol>}
    </section>
  );
}
