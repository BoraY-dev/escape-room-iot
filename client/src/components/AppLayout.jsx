// Rozvržení přihlášené části: horní lišta (aplikace, drobečková navigace, uživatel, odhlášení) a obsah.
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

const ROLE_LABEL = { operator: "provozovatel", gameMaster: "game master" };

export default function AppLayout({ title, breadcrumbs = [], actions = null, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const parent = breadcrumbs.at(-2)?.to;

  function goBack() {
    // Přímý odkaz nemá známou předchozí obrazovku v aplikaci.
    if (state?.fromRoomLink) navigate(-1);
    else navigate(parent, { replace: true });
  }

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">Escape Room IoT</Link>
        {user && (
          <div className="user">
            <span>{user.name} <small>({ROLE_LABEL[user.role] ?? user.role})</small></span>
            <button className="link" onClick={logout}>Odhlásit</button>
          </div>
        )}
      </header>
      <main className="content">
        {breadcrumbs.length > 0 && (
          <nav className="breadcrumbs" aria-label="Navigace">
            {parent && <button type="button" className="link" onClick={goBack}>← Zpět</button>}
            {parent && " · "}
            {breadcrumbs.map((b, i) => (
              <span key={i}>{b.to ? <Link to={b.to}>{b.label}</Link> : b.label}{i < breadcrumbs.length - 1 && " › "}</span>
            ))}
          </nav>
        )}
        <div className="page-head">
          {title && <h1>{title}</h1>}
          {actions && <div className="actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
