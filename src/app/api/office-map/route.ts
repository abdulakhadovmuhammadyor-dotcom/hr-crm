import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import { getOfficeMapSnapshot } from "@/lib/office-map";

const MAX_PLAN_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  const snapshot = await getOfficeMapSnapshot();
  return NextResponse.json(snapshot, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  try {
    const form = await request.formData();
    const file = form.get("plan");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Выберите файл плана" }, { status: 400 });
    }
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ error: "Допустимы PNG, JPEG, WebP или SVG" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_PLAN_SIZE) {
      return NextResponse.json({ error: "Файл должен быть не больше 5 МБ" }, { status: 400 });
    }

    const fileName = `office-plan-upload.${ext}`;
    const target = path.join(process.cwd(), "data", fileName);
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, Buffer.from(await file.arrayBuffer()));
    await fs.rename(tmp, target);

    const db = await readDb();
    db.officePlanFile = fileName;
    db.officePlanUpdatedAt = new Date().toISOString();
    await writeDb(db);

    const snapshot = await getOfficeMapSnapshot();
    return NextResponse.json({ ok: true, snapshot });
  } catch {
    return NextResponse.json({ error: "Не удалось загрузить план" }, { status: 500 });
  }
}
