import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { NewRequestForm } from "@/components/new-request-form";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function NewRequestPage() {
  const session = await getSession();
  if (session?.systemRole !== "admin") {
    redirect("/requests");
  }
  const db = await readDb();

  return (
    <AppShell active="/requests">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Новая заявка</h1>
        <p className="page-subtitle">Создание заявки: клиент, описание, статус, ответственный и срок.</p>
      </div>

      <div className="card" style={{ padding: 20, maxWidth: 760 }}>
        <NewRequestForm
          clients={db.clients.map((c) => ({ id: c.id, name: c.name }))}
          employees={db.employees.filter((e) => e.isActive).map((e) => ({ id: e.id, fullName: e.fullName }))}
        />
      </div>
    </AppShell>
  );
}
