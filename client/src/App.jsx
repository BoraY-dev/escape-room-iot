// Routy aplikace podle frontend.md (6 rout). Profily: Operators = provozovatel, GameMasters = game master.
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import Login from "./routes/Login.jsx";
import RoomList from "./routes/RoomList.jsx";
import RoomDetail from "./routes/RoomDetail.jsx";
import ScenarioEditor from "./routes/ScenarioEditor.jsx";
import GameControl from "./routes/GameControl.jsx";
import NotFound from "./routes/NotFound.jsx";

// Všechny přihlášené routy jsou pro oba profily; co game master nesmí měnit, skrývá routa sama (pravidla zobrazení).
const protect = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={protect(<RoomList />)} />
      <Route path="/rooms/:roomId" element={protect(<RoomDetail />)} />
      <Route path="/rooms/:roomId/scenario" element={protect(<ScenarioEditor />)} />
      <Route path="/rooms/:roomId/game" element={protect(<GameControl />)} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
