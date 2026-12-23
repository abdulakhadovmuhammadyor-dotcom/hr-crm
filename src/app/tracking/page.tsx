import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { LiveTrackingView } from "@/components/live-tracking-view";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { getTrackingSnapshot } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export default async function TrackingPage() {
  const session = await getSession();
  if (session?.systemRole !== "admin") redirect("/dashboard");

  const now = new Date();
  const db = await readDb();
  const initial = await getTrackingSnapshot(now);
  const employees = db.employees
    .filter((e) => e.isActive)
    .map((e) => ({ id: e.id, fullName: e.fullName, roleTitle: e.roleTitle }));

  return (
    <AppShell active="/tracking">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Слежение в реальном времени</h1>
        <p className="page-subtitle">
          Геопозиция одного выбранного сотрудника с его смартфона каждые 10 секунд — с момента прихода до конца рабочего дня.
        </p>
      </div>

      <LiveTrackingView initial={initial} employees={employees} canManage />
    </AppShell>
  );
}
