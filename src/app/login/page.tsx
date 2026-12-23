import { LoginForm } from "@/components/login-form";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "var(--login-bg)",
      }}
    >
      <div style={{ position: "fixed", top: 18, right: 18 }}>
        <ThemeToggle compact />
      </div>
      <div style={{ width: "100%", maxWidth: 460 }}>
        <div style={{ marginBottom: 24, textAlign: "center" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: "var(--brand)",
                color: "white",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                fontSize: 18,
              }}
            >
              O
            </div>
            <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
              Офис-CRM
            </span>
          </div>
          <h1 className="page-title" style={{ marginBottom: 8 }}>
            Вход в систему
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Веб-студия · внутренняя панель офиса
          </p>
        </div>

        <div className="card" style={{ padding: 28 }}>
          <LoginForm />
        </div>

        <div className="card" style={{ padding: 18, marginTop: 16, background: "var(--surface-3)" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: "var(--text)" }}>
            Тестовые аккаунты
          </div>
          <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
            <div>
              <b>Админ:</b> логин <code>admin</code> · пароль <code>Admin123!</code>
            </div>
            <div>
              <b>Сотрудник:</b> логин <code>timur</code> (или malika / jamshid / nodira / sherzod) · пароль <code>User123!</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
