// Barevný štítek stavu gateway, zařízení nebo hry.
//   <StatusBadge status="online" />   <StatusBadge status={game.state} />
const LABELS = {
  online: "online",
  offline: "offline",
  pending: "čeká na registraci",
  active: "aktivní",
  ready: "připravena",
  running: "probíhá",
  paused: "pozastavena",
  completed: "dokončena",
  expired: "čas vypršel",
  terminated: "ukončena",
};

const COLOR = {
  online: "green", active: "green", running: "green", completed: "blue",
  offline: "red", expired: "red", terminated: "grey",
  pending: "orange", paused: "orange", ready: "blue",
};

export default function StatusBadge({ status, label }) {
  if (!status) return null;
  return <span className={`badge badge-${COLOR[status] ?? "grey"}`}>{label ?? LABELS[status] ?? status}</span>;
}
