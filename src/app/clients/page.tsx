import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { ClientsManager } from "@/components/clients-manager";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const session = await getSession();
  const db = await readDb();
  return (
    <AppShell active="/clients">
      <div style={{ marginBottom: 24 }}>
        <h1 className="page-title">Клиенты</h1>
        <p className="page-subtitle">Клиенты веб-студии: контакты и адрес на карте Ташкента.</p>
      </div>
      <ClientsManager
        initialClients={db.clients.map((c) => ({
          id: c.id,
          name: c.name,
          company: c.company,
          phone: c.phone,
          address: c.address,
          lat: c.lat,
          lng: c.lng,
          notes: c.notes,
        }))}
        canManage={session?.systemRole === "admin"}
      />
    </AppShell>
  );
}
