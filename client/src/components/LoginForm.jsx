// Formulář přihlášení (user/login): e-mail 3–254 znaků, heslo 1–200 znaků jako validace backendu.
import { useState } from "react";
import ErrorMessage from "./ErrorMessage.jsx";

export default function LoginForm({ onSubmit, loading = false, error = null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const valid = email.trim().length >= 3 && password.length >= 1;

  return (
    <form className="form" onSubmit={(e) => { e.preventDefault(); if (valid && !loading) onSubmit({ email: email.trim(), password }); }}>
      <label>
        E-mail
        <input type="email" autoComplete="username" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} autoFocus />
      </label>
      <label>
        Heslo
        <input type="password" autoComplete="current-password" value={password} maxLength={200} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <ErrorMessage error={error} />
      <button type="submit" className="primary" disabled={!valid || loading}>{loading ? "Přihlašuji…" : "Přihlásit"}</button>
    </form>
  );
}
