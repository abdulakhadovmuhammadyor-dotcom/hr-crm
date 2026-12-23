import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { getEmployeeStatus, reasonLabel } from "@/lib/status";
import { EmployeeAdminPanel } from "@/components/employee-admin-panel";

export const dynamic = "force-dynamic";

function statusBadge(status: string) {
  if (status === "in_office")
    return <span className="badge badge-green">В офисе</span>;
  if (status === "out_of_office")
    return <span className="badge badge-yellow">Вне офиса</span>;
  return <span className="badge badge-gray">Не на работе</span>;
}

export default async function EmployeesPage() {
  const session = await getSession();
  const db = await readDb();
  const now = new Date();

  const employees = db.employees.map((e) => {
    const workplace = db.workplaces.find((w) => w.id === e.workplaceId);
    const current = getEmployeeStatus(db, e.id, now);
    return { ...e, workplace, current };
  });

  const workplaces = db.workplaces;

  return (
    <AppShell active="/employees">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Сотрудники</h1>
        <p className="page-subtitle">
          Список команды, рабочие места и текущий статус. Данные вымышленные.
        </p>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Имя</th>
                <th>Должность</th>
                <th>Логин</th>
                <th>Рабочее место</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Примечание</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td style={{ fontWeight: 600 }}>{e.fullName}</td>
                  <td className="muted">{e.roleTitle}</td>
                  <td><code>{e.login}</code></td>
                  <td>{e.workplace ? `${e.workplace.name} (${e.workplace.zone})` : <span className="muted">—</span>}</td>
                  <td>
                    {e.systemRole === "admin" ? (
                      <span className="badge badge-red">Админ</span>
                    ) : (
                      <span className="badge badge-gray">Сотрудник</span>
                    )}
                  </td>
                  <td>{statusBadge(e.current.status)}</td>
                  <td className="muted">
                    {e.current.status === "out_of_office"
                      ? reasonLabel(e.current.reason)
                      : e.current.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {session?.systemRole === "admin" ? (
        <EmployeeAdminPanel
          employees={employees.map((e) => ({
            id: e.id,
            fullName: e.fullName,
            roleTitle: e.roleTitle,
            login: e.login,
            workplaceId: e.workplaceId,
            systemRole: e.systemRole,
          }))}
          workplaces={workplaces}
        />
      ) : (
        <div className="card" style={{ padding: 18 }}>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            Добавлять и менять сотрудников может только админ.
          </p>
        </div>
      )}
    </AppShell>
  );
}
