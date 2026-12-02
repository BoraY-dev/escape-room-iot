// Routa NotFound (*) – neexistující adresa.
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import AppLayout from "../components/AppLayout.jsx";

export default function NotFound() {
  const { token } = useAuth();
  return (
    <AppLayout title="Stránka neexistuje">
      <p>Adresa, kterou hledáte, v aplikaci není.</p>
      {token ? <Link to="/">Přehled místností</Link> : <Link to="/login">Přihlásit</Link>}
    </AppLayout>
  );
}
