import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { Client } from "@/lib/types";

function clean(v: unknown) {
  return String(v ?? "").trim();
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const db = await readDb();
  return NextResponse.json({ clients: db.clients });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = clean(body.name);
    const phone = clean(body.phone);
    const address = clean(body.address);
    const company = clean(body.company);
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!name || !phone || !address) {
      return NextResponse.json({ error: "Заполните имя, телефон и адрес" }, { status: 400 });
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: "Укажите точку на карте" }, { status: 400 });
    }

    const db = await readDb();
    const client: Client = {
      id: `c-${Date.now()}`,
      name,
      company: company || name,
      phone,
      email: "",
      address,
      lat,
      lng,
      notes: clean(body.notes),
    };
    db.clients.push(client);
    await writeDb(db);
    return NextResponse.json({ ok: true, client });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
