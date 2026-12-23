import { AppShell } from "@/components/app-shell";
import { readDb } from "@/lib/db";
import { getEmployeeStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

function colorFor(status: string) {
  if (status === "in_office") return { bg: "var(--ok-soft)", border: "var(--ok)", text: "var(--ok-text)" };
  if (status === "out_of_office") return { bg: "var(--warn-soft)", border: "var(--warn)", text: "var(--warn-text)" };
  return { bg: "var(--neutral-soft)", border: "var(--line)", text: "var(--neutral-text)" };
}

export default async function OfficeMapPage() {
  const db = await readDb();
  const now = new Date();
  const workplaces = db.workplaces.map((w) => {
    const employee = db.employees.find((e) => e.workplaceId === w.id);
    const status = employee ? getEmployeeStatus(db, employee.id, now) : null;
    return { ...w, employee, status };
  });

  return (
    <AppShell active="/office-map">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">План офиса</h1>
        <p className="page-subtitle">Схема рабочих мест и текущее положение сотрудников.</p>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap", fontSize: 13 }}>
          <span><span style={{ display: "inline-block", width: 10, height: 10, background: "var(--ok)", borderRadius: 99, marginRight: 6 }} />В офисе</span>
          <span><span style={{ display: "inline-block", width: 10, height: 10, background: "var(--warn)", borderRadius: 99, marginRight: 6 }} />Вне офиса</span>
          <span><span style={{ display: "inline-block", width: 10, height: 10, background: "var(--muted)", borderRadius: 99, marginRight: 6 }} />Не на работе / свободно</span>
        </div>

        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: 900,
            aspectRatio: "16 / 9",
            background: "var(--map-stage)",
            border: "1px solid var(--line)",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", left: 16, top: 14, fontSize: 12, color: "var(--muted-2)", fontWeight: 700 }}>
            СХЕМА ОФИСА · ВЕБ-СТУДИЯ
          </div>
          {workplaces.map((w) => {
            const st = w.status?.status || "not_at_work";
            const c = colorFor(w.employee ? st : "not_at_work");
            return (
              <div
                key={w.id}
                style={{
                  position: "absolute",
                  left: `${w.x}%`,
                  top: `${w.y}%`,
                  width: 170,
                  transform: "translate(-10%, -10%)",
                  background: c.bg,
                  border: `1px solid ${c.border}`,
                  borderRadius: 12,
                  padding: "10px 12px",
                  boxShadow: "0 4px 10px var(--shadow)",
                }}
              >
                <div style={{ fontSize: 11, color: "var(--muted-2)", marginBottom: 4, fontWeight: 700 }}>
                  {w.name} · {w.zone}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-strong)", marginBottom: 4 }}>
                  {w.employee ? w.employee.fullName : "Свободное место"}
                </div>
                <div style={{ fontSize: 12, color: c.text, fontWeight: 700 }}>
                  {w.employee ? (st === "in_office" ? "В офисе" : st === "out_of_office" ? "Вне офиса" : "Не на работе") : "—"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
