// Dlaždice místnosti v přehledu (frontend.md → RoomTile): název, stav gateway, online zařízení,
// stav hry a odkazy Detail, Scénář, Řízení hry.
//   <RoomTile room={položka z room/list} />
import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";

// Stav gateway jedním štítkem: bez gateway / čeká na registraci / online / offline
function GatewayBadge({ gateway }) {
  if (!gateway) return <StatusBadge status="none" label="bez gateway" />;
  if (gateway.state === "pending") return <StatusBadge status="pending" />;
  return <StatusBadge status={gateway.online ? "online" : "offline"} />;
}

export default function RoomTile({ room }) {
  const { id, name, description, gateway, deviceSummary, currentGameState } = room;
  const detailUrl = `/rooms/${id}`;

  return (
    <article className="card room-tile">
      <h2><Link state={{ fromRoomLink: true }} to={detailUrl}>{name}</Link></h2>
      {description && <p className="muted room-tile-description">{description}</p>}

      <dl className="facts">
        <dt>Gateway</dt>
        <dd><GatewayBadge gateway={gateway} /></dd>
        <dt>Zařízení</dt>
        <dd>{deviceSummary.total ? `${deviceSummary.online} / ${deviceSummary.total} online` : "žádná"}</dd>
        <dt>Hra</dt>
        <dd>{currentGameState ? <StatusBadge status={currentGameState} /> : <span className="muted">žádná</span>}</dd>
      </dl>

      <div className="tile-links">
        <Link state={{ fromRoomLink: true }} to={detailUrl}>Detail</Link>
        <Link state={{ fromRoomLink: true }} to={`${detailUrl}/scenario`}>Scénář</Link>
        {gateway ? (
          <Link state={{ fromRoomLink: true }} to={`${detailUrl}/game`}>Řízení hry</Link>
        ) : (
          <span className="link-disabled" aria-disabled="true" title="Místnost nemá gateway – hru nelze spustit.">Řízení hry</span>
        )}
      </div>
    </article>
  );
}
