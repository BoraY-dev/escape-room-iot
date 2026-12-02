// Routa RoomList (/) – přehled místností. Vlastník: Vítek (větev fe-rooms).
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Placeholder from "../components/Placeholder.jsx";

export default function RoomList() {
  // room/list à 10 s (rozhodnutí v CLAUDE.md)
  const rooms = usePolling(() => api.get("room/list", { pageInfo: { pageIndex: 0, pageSize: 50 } }), 10_000);

  return (
    <AppLayout title="Místnosti">
      <ErrorMessage error={rooms.error} />
      <Placeholder
        owner="Vítek (fe-rooms)"
        todo={[
          "RoomTile pro každou místnost (StatusBadge gateway, online zařízení, stav hry)",
          "RoomForm + tlačítko Nová místnost (room/create) – jen Operators",
          "Odkaz Řízení hry disabled, když místnost nemá gateway",
          "Prázdný stav „Zatím žádná místnost“, stránkování ?page",
        ]}
        data={rooms.data}
      />
      {/* dočasné odkazy, aby šlo proklikat ostatní routy */}
      <ul>
        {rooms.data?.itemList?.map((r) => (
          <li key={r.id}>
            <Link to={`/rooms/${r.id}`}>{r.name}</Link> · <Link to={`/rooms/${r.id}/scenario`}>scénář</Link> · <Link to={`/rooms/${r.id}/game`}>řízení hry</Link>
          </li>
        ))}
      </ul>
    </AppLayout>
  );
}
