import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { readDb, writeDb, safeEmployee } from "@/lib/db";
import { getSession } from "@/lib/auth";
import type { Employee, SystemRole } from "@/lib/types";

function clean(value: unknown) {
  return String(value ?? "").trim();
}

function isRole(value: unknown): value is SystemRole {
  return value === "admin" || value === "employee";
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  const db = await readDb();
  return NextResponse.json({ employees: db.employees.map(safeEmployee) });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const fullName = clean(body.fullName);
    const roleTitle = clean(body.roleTitle);
    const login = clean(body.login);
    const password = String(body.password ?? "");
    const workplaceId = clean(body.workplaceId) || null;
    const systemRole = body.systemRole;

    if (!fullName || !roleTitle || !login || !password) {
      return NextResponse.json({ error: "Заполните имя, должность, логин и пароль" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Пароль должен быть не короче 6 символов" }, { status: 400 });
    }
    if (!isRole(systemRole)) {
      return NextResponse.json({ error: "Некорректная роль" }, { status: 400 });
    }

    const db = await readDb();
    const exists = db.employees.some((e) => e.login.toLowerCase() === login.toLowerCase());
    if (exists) {
      return NextResponse.json({ error: "Такой логин уже существует" }, { status: 400 });
    }

    const employee: Employee = {
      id: `emp-${Date.now()}`,
      fullName,
      roleTitle,
      login,
      passwordHash: await bcrypt.hash(password, 10),
      phone: "",
      email: `${login.toLowerCase()}@webstudio.local`,
      systemRole,
      workplaceId,
      isActive: true,
    };

    db.employees.push(employee);
    await writeDb(db);
    return NextResponse.json({ ok: true, employee: safeEmployee(employee) });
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
    if (!id) return NextResponse.json({ error: "Не указан сотрудник" }, { status: 400 });

    const db = await readDb();
    const employee = db.employees.find((e) => e.id === id);
    if (!employee) return NextResponse.json({ error: "Сотрудник не найден" }, { status: 404 });

    const fullName = clean(body.fullName);
    const roleTitle = clean(body.roleTitle);
    const login = clean(body.login);
    const workplaceId = clean(body.workplaceId) || null;
    const systemRole = body.systemRole;
    const password = String(body.password ?? "");

    if (!fullName || !roleTitle || !login) {
      return NextResponse.json({ error: "Имя, должность и логин обязательны" }, { status: 400 });
    }
    if (!isRole(systemRole)) {
      return NextResponse.json({ error: "Некорректная роль" }, { status: 400 });
    }

    const loginTaken = db.employees.some(
      (e) => e.id !== id && e.login.toLowerCase() === login.toLowerCase(),
    );
    if (loginTaken) {
      return NextResponse.json({ error: "Такой логин уже существует" }, { status: 400 });
    }

    employee.fullName = fullName;
    employee.roleTitle = roleTitle;
    employee.login = login;
    employee.workplaceId = workplaceId;
    employee.systemRole = systemRole;
    if (password) {
      if (password.length < 6) {
        return NextResponse.json({ error: "Пароль должен быть не короче 6 символов" }, { status: 400 });
      }
      employee.passwordHash = await bcrypt.hash(password, 10);
    }

    await writeDb(db);
    return NextResponse.json({ ok: true, employee: safeEmployee(employee) });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
