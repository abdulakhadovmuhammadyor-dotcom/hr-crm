import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { RequestItem, RequestStatus } from "@/lib/types";

function clean(v: unknown) {
  return String(v ?? "").trim();
}

const statuses: RequestStatus[] = ["new", "assigned", "in_progress", "done"];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const db = await readDb();
  return NextResponse.json({ requests: db.requests });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = clean(body.title);
    const description = clean(body.description);
    const clientId = clean(body.clientId);
    const assigneeEmployeeId = clean(body.assigneeEmployeeId) || null;
    const dueDate = clean(body.dueDate) || null;
    let status = (body.status as RequestStatus) || "new";

    if (!title || !clientId) {
      return NextResponse.json({ error: "Укажите название и клиента" }, { status: 400 });
    }
    if (!statuses.includes(status)) status = "new";
    // Если назначили сотрудника, а статус "новая" - логично сделать "назначена"
    if (assigneeEmployeeId && status === "new") status = "assigned";
    if (!assigneeEmployeeId && status === "assigned") status = "new";

    const db = await readDb();
    if (!db.clients.some((c) => c.id === clientId)) {
      return NextResponse.json({ error: "Клиент не найден" }, { status: 400 });
    }
    if (assigneeEmployeeId && !db.employees.some((e) => e.id === assigneeEmployeeId)) {
      return NextResponse.json({ error: "Сотрудник не найден" }, { status: 400 });
    }

    const item: RequestItem = {
      id: `r-${Date.now()}`,
      title,
      description,
      clientId,
      assigneeEmployeeId,
      status,
      dueDate,
      createdAt: new Date().toISOString(),
    };
    db.requests.push(item);
    await writeDb(db);
    return NextResponse.json({ ok: true, request: item });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const id = clean(body.id);
    const db = await readDb();
    const item = db.requests.find((r) => r.id === id);
    if (!item) return NextResponse.json({ error: "Заявка не найдена" }, { status: 404 });

    if (typeof body.title === "string") item.title = clean(body.title) || item.title;
    if (typeof body.description === "string") item.description = clean(body.description);
    if (typeof body.clientId === "string" && clean(body.clientId)) item.clientId = clean(body.clientId);
    if (typeof body.dueDate !== "undefined") item.dueDate = clean(body.dueDate) || null;

    if (typeof body.assigneeEmployeeId !== "undefined") {
      const nextAssignee = clean(body.assigneeEmployeeId) || null;
      if (nextAssignee && !db.employees.some((e) => e.id === nextAssignee)) {
        return NextResponse.json({ error: "Сотрудник не найден" }, { status: 400 });
      }
      item.assigneeEmployeeId = nextAssignee;
      // Авто-статус при назначении
      if (nextAssignee && item.status === "new") item.status = "assigned";
      if (!nextAssignee && item.status === "assigned") item.status = "new";
    }

    if (typeof body.status === "string" && statuses.includes(body.status as RequestStatus)) {
      item.status = body.status as RequestStatus;
    }

    await writeDb(db);
    return NextResponse.json({ ok: true, request: item });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
