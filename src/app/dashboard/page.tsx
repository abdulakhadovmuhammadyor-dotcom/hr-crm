import { AppShell } from "@/components/app-shell";
import { OfficeMiniMap } from "@/components/office-mini-map";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { getEmployeeStatus } from "@/lib/status";
import { getOfficeMapSnapshot } from "@/lib/office-map";

export const dynamic = "force-dynamic";

function statusBadge(status: string) {
  if (status === "in_office")
    return <span className="badge badge-green">В офисе</span>;
  if (status === "out_of_office")
    return <span className="badge badge-yellow">Вне офиса</span>;
  return <span className="badge badge-gray">Не на работе</span>;
}

export default async function DashboardPage() {
  const session = await getSession();
  const db = await readDb();
  const now = new Date();

  const employees = db.employees.filter((e) => e.isActive);
  const rows = employees.map((e) => ({
    employee: e,
    current: getEmployeeStatus(db, e.id, now),
  }));

  const inOffice = rows.filter((r) => r.current.status === "in_office").length;
  const outOffice = rows.filter((r) => r.current.status === "out_of_office").length;
  const notAtWork = rows.filter((r) => r.current.status === "not_at_work").length;
  const lateToday = db.attendanceDays.filter(
    (d) => d.date === now.toISOString().slice(0, 10) && d.isLate,
  ).length;
  const isAdmin = session?.systemRole === "admin";
  const initialMap = isAdmin ? await getOfficeMapSnapshot(now) : null;

  return (
    <AppShell active="/dashboard">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Обзор офиса</h1>
        <p className="page-subtitle">
          Добро пожаловать, {session?.fullName}. Здесь видно текущее состояние команды.
        </p>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card" style={{ padding: 20 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>В офисе</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--ok-text)" }}>{inOffice}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Вне офиса</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--warn-text)" }}>{outOffice}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Не на работе</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--neutral-text)" }}>{notAtWork}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Опоздали сегодня</div>
          <div style={{ fontSize: 32, fontWeight: 800, color: "var(--danger-text)" }}>{lateToday}</div>
        </div>
      </div>

      {initialMap && <OfficeMiniMap initial={initialMap} canUpload={isAdmin} />}

      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Сотрудники сейчас</h2>
            <p className="muted" style={{ margin: "4px 0 0 0", fontSize: 14 }}>
              Текущий статус по каждому сотруднику.
            </p>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Сотрудник</th>
                <th>Должность</th>
                <th>Статус</th>
                <th>Комментарий</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ employee, current }) => (
                <tr key={employee.id}>
                  <td style={{ fontWeight: 600 }}>{employee.fullName}</td>
                  <td className="muted">{employee.roleTitle}</td>
                  <td>{statusBadge(current.status)}</td>
                  <td className="muted">{current.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
