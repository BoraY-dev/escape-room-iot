// Routa RoomDetail (/rooms/:roomId) – místnost, gateway, zařízení. Vlastník: Vítek (větev fe-rooms).
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Placeholder from "../components/Placeholder.jsx";

export default function RoomDetail() {
  const { roomId } = useParams();
  const room = usePolling(() => api.get("room/get", { id: roomId }), 0, [roomId]);
  const devices = usePolling(() => api.get("device/list", { roomId }), 10_000, [roomId]);

  return (
    <AppLayout title={room.data?.name ?? "Místnost"} breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: room.data?.name ?? "…" }]}>
      <ErrorMessage error={room.error ?? devices.error} />
      <Placeholder
        owner="Vítek (fe-rooms)"
        todo={[
          "RoomForm v režimu úprav (room/update), Smazat místnost s ConfirmDialog (room/delete)",
          "GatewayPanel: Vytvořit (gateway/create, registrační kód jen jednou), Smazat (gateway/delete)",
          "DeviceTable s přejmenováním zařízení (device/update), prázdný stav s návodem",
          "GameMasters: vše jen ke čtení; roomDoesNotExist → odkaz zpět na přehled",
        ]}
        data={{ room: room.data, devices: devices.data }}
      />
    </AppLayout>
  );
}
