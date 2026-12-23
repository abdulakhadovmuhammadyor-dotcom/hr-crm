"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка входа");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Не удалось подключиться к серверу");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div style={{ marginBottom: 16 }}>
        <label className="label" htmlFor="login">
          Логин
        </label>
        <input
          id="login"
          className="input"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          placeholder="Введите логин"
          autoComplete="username"
          required
        />
      </div>
      <div style={{ marginBottom: 18 }}>
        <label className="label" htmlFor="password">
          Пароль
        </label>
        <input
          id="password"
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Введите пароль"
          autoComplete="current-password"
          required
        />
      </div>
      {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%" }}>
        {loading ? "Входим..." : "Войти"}
      </button>
    </form>
  );
}
