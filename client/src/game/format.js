export function formatDuration(seconds = 0) {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 60).toString().padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;
}

export function formatTime(value) {
  return value ? new Date(value).toLocaleString("cs-CZ") : "—";
}

// Cursor používá čas přijetí, zobrazení čas vzniku (gateway může odesílat starší události).
export function mergeEvents(previous, incoming, maxItems = 50) {
  return [...new Map([...previous, ...incoming].map((event) => [event.id, event])).values()]
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt) || b.id.localeCompare(a.id))
    .slice(0, maxItems);
}

export function eventCursor(events, previous) {
  return events.reduce((cursor, event) => !cursor || Date.parse(event.createdAt) > Date.parse(cursor) ? event.createdAt : cursor, previous);
}
