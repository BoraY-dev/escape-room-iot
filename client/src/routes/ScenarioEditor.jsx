// Routa ScenarioEditor (/rooms/:roomId/scenario) – hádanky a pravidla. Vlastník: Vítek (větev fe-scenario).
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import usePolling from "../hooks/usePolling.js";
import AppLayout from "../components/AppLayout.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Placeholder from "../components/Placeholder.jsx";

export default function ScenarioEditor() {
  const { roomId } = useParams();
  const scenario = usePolling(() => api.get("scenario/get", { roomId }), 0, [roomId]);
  const devices = usePolling(() => api.get("device/list", { roomId }), 0, [roomId]);

  return (
    <AppLayout title="Scénář" breadcrumbs={[{ label: "Místnosti", to: "/" }, { label: "Místnost", to: `/rooms/${roomId}` }, { label: "Scénář" }]}>
      <ErrorMessage error={scenario.error ?? devices.error} />
      <Placeholder
        owner="Vítek (fe-scenario)"
        todo={[
          "ScenarioSettings: časový limit a tlačítko pro nápovědu (scenario/update)",
          "PuzzleCard pro každou hádanku, Smazat s ConfirmDialog (puzzle/delete)",
          "PuzzleEditor + RuleEditor 1–10 pravidel (puzzle/create, puzzle/update), validace jako backend",
          "GameMasters jen čtení; během hry (running/paused) úpravy disabled",
        ]}
        data={{ scenario: scenario.data, devices: devices.data }}
      />
    </AppLayout>
  );
}
