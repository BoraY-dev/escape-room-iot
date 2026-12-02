// Obal rout, které vyžadují přihlášení (frontend.md → ProtectedRoute).
// Bez tokenu přesměruje na /login?redirect=…, při nepovoleném profilu zobrazí „Nemáte oprávnění“.
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import AppLayout from "../components/AppLayout.jsx";

export default function ProtectedRoute({ profiles = ["Operators", "GameMasters"], children }) {
  const { token, profile } = useAuth();
  const location = useLocation();

  if (!token) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (!profiles.includes(profile)) {
    return (
      <AppLayout title="Nemáte oprávnění">
        <p>Tato stránka je dostupná jen pro profil {profiles.join(" nebo ")}.</p>
      </AppLayout>
    );
  }
  return children;
}
