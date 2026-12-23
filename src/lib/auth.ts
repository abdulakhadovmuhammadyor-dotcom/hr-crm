import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { SessionUser } from "@/lib/types";
import { readDb, safeEmployee } from "@/lib/db";

const COOKIE_NAME = "office_crm_session";

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    // Для dev-режима, чтобы проект запускался даже без .env.local.
    // В реальной настройке секрет должен быть в .env.local (см. .env.example).
    return new TextEncoder().encode("dev-insecure-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const user = payload as unknown as SessionUser;
    if (!user?.id || !user?.login || !user?.systemRole) return null;
    return {
      id: user.id,
      login: user.login,
      fullName: user.fullName,
      systemRole: user.systemRole,
    };
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireSession();
  if (session.systemRole !== "admin") {
    throw new Error("FORBIDDEN");
  }
  return session;
}

export async function authenticate(login: string, password: string) {
  const db = await readDb();
  const user = db.employees.find(
    (e) => e.login.toLowerCase() === login.toLowerCase() && e.isActive,
  );
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  return safeEmployee(user);
}

export function toSessionUser(user: {
  id: string;
  login: string;
  fullName: string;
  systemRole: "admin" | "employee";
}): SessionUser {
  return {
    id: user.id,
    login: user.login,
    fullName: user.fullName,
    systemRole: user.systemRole,
  };
}
