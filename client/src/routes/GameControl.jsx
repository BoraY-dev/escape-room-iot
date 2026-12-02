// Routa GameControl (/rooms/:roomId/game) – řízení a živý přehled hry. Vlastník: Lukáš (větev fe-game).
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Placeholder from "../components/Placeholder.jsx";

export default function GameControl() {
  const { roomId } = useParams();
  // TODO Lukáš: posílat eventsSince (čas poslední přijaté události) a události skládat do EventFeed
  const current = usePolling(() => api.get("game/getCurrent", { roomId }), 2_000, [roomId]);

  return (
    <AppLayout title="Řízení hry" breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: "Místnost", to: `/rooms/${roomId}` }, { label: "Řízení hry" }]}>
      <ErrorMessage error={current.error} />
      <Placeholder
        owner="Lukáš (fe-game)"
        todo={[
          "GameControlPanel: Reset, Start, Pauza/Pokračovat, Ukončit s důvodem (ConfirmDialog withReason)",
          "GameTimer (zbývající čas počítaný v prohlížeči mezi dotazy), PuzzleStateList s Vyřešit/Vrátit",
          "AlertList (nápověda, vypršení času, offline zařízení), EventFeed s eventsSince",
          "Bez hry výzva „Připravte místnost tlačítkem Reset“; varování z dtoOut přes ErrorMessage warnings",
        ]}
        data={current.data}
      />
    </AppLayout>
  );
}
