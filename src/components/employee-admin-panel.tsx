"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type EmployeeItem = {
  id: string;
  fullName: string;
  roleTitle: string;
  login: string;
  workplaceId: string | null;
  systemRole: "admin" | "employee";
};

type WorkplaceItem = { id: string; name: string; zone: string };

export function EmployeeAdminPanel({
  employees,
  workplaces,
}: {
  employees: EmployeeItem[];
  workplaces: WorkplaceItem[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [selectedId, setSelectedId] = useState<string>(employees[0]?.id ?? "");
  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [workplaceId, setWorkplaceId] = useState<string>("");
  const [systemRole, setSystemRole] = useState<"admin" | "employee">("employee");
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  function loadForEdit(id: string) {
    setSelectedId(id);
    const e = employees.find((x) => x.id === id);
    if (!e) return;
    setFullName(e.fullName);
    setRoleTitle(e.roleTitle);
    setLogin(e.login);
    setWorkplaceId(e.workplaceId ?? "");
    setSystemRole(e.systemRole);
    setPassword("");
  }

  function switchMode(next: "create" | "edit") {
    setMode(next);
    setMessage(null);
    if (next === "create") {
      setFullName("");
      setRoleTitle("");
      setLogin("");
      setPassword("");
      setWorkplaceId("");
      setSystemRole("employee");
    } else {
      loadForEdit(selectedId || employees[0]?.id || "");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        fullName,
        roleTitle,
        login,
        workplaceId: workplaceId || null,
        systemRole,
      };
      if (mode === "edit") payload.id = selectedId;
      if (password) payload.password = password;
      if (mode === "create" && !password) {
        setMessage({ type: "err", text: "Для нового сотрудника нужен пароль." });
        setLoading(false);
        return;
      }

      const res = await fetch("/api/employees", {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Ошибка сохранения" });
        return;
      }
      setMessage({
        type: "ok",
        text: mode === "create" ? "Сотрудник добавлен." : "Данные сотрудника обновлены.",
      });
      if (mode === "create") {
        setFullName("");
        setRoleTitle("");
        setLogin("");
        setPassword("");
        setWorkplaceId("");
        setSystemRole("employee");
      } else {
        setPassword("");
      }
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Ошибка сети." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
            Управление сотрудниками
          </h2>
          <p className="muted" style={{ margin: "4px 0 0 0", fontSize: 14 }}>
            Админ может добавить сотрудника или изменить данные.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className={`btn ${mode === "create" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => switchMode("create")}
          >
            Добавить
          </button>
          <button
            type="button"
            className={`btn ${mode === "edit" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => switchMode("edit")}
          >
            Редактировать
          </button>
        </div>
      </div>

      <form onSubmit={submit}>
        {mode === "edit" && (
          <div style={{ marginBottom: 14 }}>
            <label className="label">Кого изменить</label>
            <select
              className="input"
              value={selectedId}
              onChange={(e) => loadForEdit(e.target.value)}
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.login})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid-2">
          <div>
            <label className="label">Имя и фамилия</label>
            <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Должность</label>
            <input className="input" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required />
          </div>
          <div>
            <label className="label">Логин</label>
            <input className="input" value={login} onChange={(e) => setLogin(e.target.value)} required />
          </div>
          <div>
            <label className="label">
              Пароль {mode === "edit" ? "(оставьте пустым, чтобы не менять)" : ""}
            </label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "edit" ? "Новый пароль (необязательно)" : "Задайте пароль"}
            />
          </div>
          <div>
            <label className="label">Рабочее место</label>
            <select className="input" value={workplaceId} onChange={(e) => setWorkplaceId(e.target.value)}>
              <option value="">Не назначено</option>
              {workplaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {w.zone}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Роль в системе</label>
            <select
              className="input"
              value={systemRole}
              onChange={(e) => setSystemRole(e.target.value as "admin" | "employee")}
            >
              <option value="employee">Сотрудник</option>
              <option value="admin">Админ</option>
            </select>
          </div>
        </div>

        <p className="muted" style={{ fontSize: 13, marginTop: 14, marginBottom: 0 }}>
          Пароль сохраняется только в виде хэша (не открытым текстом).
        </p>

        {message && (
          <div className={message.type === "ok" ? "success-text" : "error-text"} style={{ marginTop: 10 }}>
            {message.text}
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Сохраняем..." : mode === "create" ? "Добавить сотрудника" : "Сохранить изменения"}
          </button>
        </div>
      </form>
    </div>
  );
}
