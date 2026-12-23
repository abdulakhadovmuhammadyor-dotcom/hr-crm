import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { RequestsManager } from "@/components/requests-manager";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const session = await getSession();
  const db = await readDb();

  const rows = db.requests
    .slice()
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .map((r) => {
      const client = db.clients.find((c) => c.id === r.clientId);
      const assignee = db.employees.find((e) => e.id === r.assigneeEmployeeId);
      return {
        id: r.id,
        title: r.title,
        description: r.description,
        clientId: r.clientId,
        clientName: client?.name || "—",
        assigneeEmployeeId: r.assigneeEmployeeId,
        assigneeName: assignee?.fullName || "",
        status: r.status,
        dueDate: r.dueDate,
      };
    });

  return (
    <AppShell active="/requests">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap" }}>
        <div>
          <h1 className="page-title">Заявки</h1>
          <p className="page-subtitle">Заявки клиентов, статусы, ответственные и сроки.</p>
        </div>
        {session?.systemRole === "admin" && (
          <Link className="btn btn-primary" href="/requests/new">
            + Новая заявка
          </Link>
        )}
      </div>

      <RequestsManager
        initialRequests={rows}
        clients={db.clients.map((c) => ({ id: c.id, name: c.name }))}
        employees={db.employees.filter((e) => e.isActive).map((e) => ({ id: e.id, fullName: e.fullName }))}
        canManage={session?.systemRole === "admin"}
      />
    </AppShell>
  );
}
