import Link from "next/link";
import { getSession } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  LayoutDashboard,
  Users,
  MapPin,
  Briefcase,
  CalendarClock,
  FileSpreadsheet,
  ClipboardList,
  Radio,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Обзор", icon: LayoutDashboard },
  { href: "/employees", label: "Сотрудники", icon: Users },
  { href: "/attendance", label: "Посещаемость", icon: CalendarClock },
  { href: "/clients", label: "Клиенты", icon: Briefcase },
  { href: "/requests", label: "Заявки", icon: ClipboardList },
  { href: "/office-map", label: "План офиса", icon: MapPin },
  { href: "/tracking", label: "Слежение", icon: Radio },
  { href: "/reports", label: "Отчёты", icon: FileSpreadsheet },
];

export async function AppShell({
  children,
  active,
}: {
  children: React.ReactNode;
  active: string;
}) {
  const session = await getSession();
  const roleLabel = session?.systemRole === "admin" ? "Админ" : "Сотрудник";

  return (
    <div style={{ minHeight: "100vh", display: "flex" }}>
      <aside
        style={{
          width: 260,
          background: "var(--surface)",
          borderRight: "1px solid var(--line)",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 4px" }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "var(--brand)",
              color: "white",
              display: "grid",
              placeItems: "center",
              fontWeight: 800,
            }}
          >
            O
          </div>
          <div>
            <div style={{ fontWeight: 800, lineHeight: 1.2 }}>Офис-CRM</div>
            <div style={{ fontSize: 12, color: "var(--muted-2)" }}>Веб-студия</div>
          </div>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 10,
                  color: isActive ? "var(--brand-text)" : "var(--text)",
                  background: isActive ? "var(--surface-tint)" : "transparent",
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", borderTop: "1px solid var(--line-2)", paddingTop: 16 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>
            {session?.fullName}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted-2)", marginBottom: 12 }}>
            {roleLabel} · {session?.login}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <ThemeToggle fullWidth />
            <LogoutButton />
          </div>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0 }}>
        <div className="container-page">{children}</div>
      </main>
    </div>
  );
}
