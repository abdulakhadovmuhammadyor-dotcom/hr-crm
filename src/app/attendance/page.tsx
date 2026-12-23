import { AppShell } from "@/components/app-shell";
import { readDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { AttendancePanel } from "@/components/attendance-panel";
import { GeoTracker } from "@/components/geo-tracker";
import { getEmployeeStatus } from "@/lib/status";
import { getActiveWorkday } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export default async function AttendancePage() {
  const session = await getSession();
  const db = await readDb();
  const now = new Date();
  const myStatus = session ? getEmployeeStatus(db, session.id, now) : null;
  const today = now.toISOString().slice(0, 10);
  const todayRecord = db.attendanceDays.find(
    (d) => d.employeeId === session?.id && d.date === today,
  );

  const isTrackedEmployee = !!session && db.trackingEmployeeId === session.id;
  const activeWorkday = session ? getActiveWorkday(db, session.id, now) : null;
  const todayPointsCount = isTrackedEmployee && activeWorkday
    ? (db.geolocationPoints || []).filter(
        (p) => p.employeeId === session?.id && p.attendanceDayId === activeWorkday.id,
      ).length
    : 0;

  const recent = db.attendanceDays
    .slice()
    .sort((a, b) => (a.date + a.checkInAt).localeCompare(b.date + b.checkInAt))
    .reverse()
    .slice(0, 20)
    .map((d) => {
      const emp = db.employees.find((e) => e.id === d.employeeId);
      return { ...d, employeeName: emp?.fullName || "—" };
    });

  return (
    <AppShell active="/attendance">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Посещаемость</h1>
        <p className="page-subtitle">
          Отметка прихода и ухода. Рабочий день начинается в 09:00, опоздание — после 09:05.
        </p>
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <AttendancePanel
          currentStatus={myStatus?.status || "not_at_work"}
          hasCheckedIn={!!todayRecord}
          hasCheckedOut={!!todayRecord?.checkOutAt}
          checkInAt={todayRecord?.checkInAt || null}
          checkOutAt={todayRecord?.checkOutAt || null}
        />

        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 8px 0", fontSize: 18, fontWeight: 800 }}>Правила</h2>
          <ul style={{ margin: 0, paddingLeft: 18, color: "var(--muted)", lineHeight: 1.8, fontSize: 14 }}>
            <li>Статусы: «Не на работе», «Вне офиса», «В офисе».</li>
            <li>При выходе выберите причину: обед, выезд на заявку, личное, конец дня.</li>
            <li>«Конец дня» завершает рабочий день.</li>
            <li>Статус записывается только с момента прихода до ухода.</li>
            <li>Начало дня — 09:00, допустимое опоздание — 5 минут.</li>
          </ul>
        </div>
      </div>

      {isTrackedEmployee && (
        <div style={{ marginBottom: 20 }}>
          <GeoTracker
            canTrackNow={!!activeWorkday}
            hasCheckedIn={!!todayRecord}
            initialCount={todayPointsCount}
          />
        </div>
      )}

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 12px 0", fontSize: 18, fontWeight: 800 }}>Последние отметки</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Сотрудник</th>
                <th>Приход</th>
                <th>Уход</th>
                <th>Опоздание</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">Пока нет отметок. Нажмите «Я пришёл», чтобы начать.</td>
                </tr>
              ) : (
                recent.map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td>
                    <td style={{ fontWeight: 600 }}>{r.employeeName}</td>
                    <td>{new Date(r.checkInAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</td>
                    <td>{r.checkOutAt ? new Date(r.checkOutAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                    <td>
                      {r.isLate ? (
                        <span className="badge badge-red">Да, {r.lateMinutes} мин</span>
                      ) : (
                        <span className="badge badge-green">Нет</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
