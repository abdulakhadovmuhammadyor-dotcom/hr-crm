import { NextResponse } from "next/server";
import { authenticate, createSession, toSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const login = String(body.login || "").trim();
    const password = String(body.password || "");

    if (!login || !password) {
      return NextResponse.json(
        { error: "Введите логин и пароль" },
        { status: 400 },
      );
    }

    const user = await authenticate(login, password);
    if (!user) {
      return NextResponse.json(
        { error: "Неверный логин или пароль" },
        { status: 401 },
      );
    }

    await createSession(toSessionUser(user));

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        login: user.login,
        fullName: user.fullName,
        systemRole: user.systemRole,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Ошибка сервера при входе" },
      { status: 500 },
    );
  }
}
