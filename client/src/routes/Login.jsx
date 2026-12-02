// Routa Login (/login) – veřejná. Po přihlášení přesměruje na ?redirect, jinak na přehled místností.
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import useAction from "../hooks/useAction.js";
import LoginForm from "../components/LoginForm.jsx";

// jen interní cesty – jinak by šlo přes ?redirect poslat uživatele na cizí web
function safeRedirect(value) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default function Login() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTo = safeRedirect(params.get("redirect"));
  const action = useAction(({ email, password }) => login(email, password));

  if (token) return <Navigate to={redirectTo} replace />;

  async function handleSubmit(credentials) {
    if (await action.run(credentials)) navigate(redirectTo, { replace: true });
  }

  return (
    <div className="login-page">
      <div className="card login-card">
        <h1>Escape Room IoT</h1>
        <p className="muted">Přihlaste se účtem provozovatele nebo game mastera.</p>
        <LoginForm onSubmit={handleSubmit} loading={action.running} error={action.error} />
      </div>
    </div>
  );
}
