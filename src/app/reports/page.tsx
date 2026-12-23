import { AppShell } from "@/components/app-shell";

export default function ReportsPage() {
  return (
    <AppShell active="/reports">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Отчёты</h1>
        <p className="page-subtitle">Раздел для выгрузки отчётов (в этой сборке — заглушка).</p>
      </div>
      <div className="card" style={{ padding: 20 }}>
        <p className="muted" style={{ margin: 0 }}>
          Отчёт в Excel будет формироваться по данным посещаемости (приход, уход, опоздания, время в офисе/вне офиса).
          Базовая структура проекта и вход уже готовы.
        </p>
      </div>
    </AppShell>
  );
}
