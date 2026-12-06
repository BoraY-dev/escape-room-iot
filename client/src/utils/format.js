// Formátování času a hodnot pro zobrazení (česky).
//   formatDateTime("2026-12-06T10:15:00Z")  → "6. 12. 2026 11:15"
//   formatAgo("2026-12-06T10:15:00Z")       → "před 12 s"

const dateTimeFormat = new Intl.DateTimeFormat("cs-CZ", { dateStyle: "short", timeStyle: "short" });

export function formatDateTime(iso) {
  return iso ? dateTimeFormat.format(new Date(iso)) : "–";
}

// Relativní čas od teď; starší než den jako datum
export function formatAgo(iso, now = Date.now()) {
  if (!iso) return "nikdy";
  const sec = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (sec < 60) return `před ${sec} s`;
  if (sec < 3600) return `před ${Math.floor(sec / 60)} min`;
  if (sec < 86400) return `před ${Math.floor(sec / 3600)} h`;
  return formatDateTime(iso);
}

export const DEVICE_TYPE_LABELS = {
  button: "tlačítko",
  accelerometer: "akcelerometr",
  thermometer: "teploměr",
  led: "LED",
};

// Poslední hodnota zařízení (device.lastValue), např. „náklon 12°“, „23 °C“
export function formatLastValue(lastValue) {
  if (!lastValue) return "–";
  const { event, value } = lastValue;
  if (event === "press") return "stisk";
  if (event === "move") return "pohyb";
  if (event === "tilt") return `náklon ${value}°`;
  if (event === "temperature") return `${value} °C`;
  return value == null ? event : `${event} ${value}`;
}
