import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";

const CONTENT_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const db = await readDb();
  let filePath = path.join(process.cwd(), "public", "office-plan.svg");
  let contentType = "image/svg+xml";

  if (db.officePlanFile && /^office-plan-upload\.(png|jpg|jpeg|webp|svg)$/.test(db.officePlanFile)) {
    const uploaded = path.join(process.cwd(), "data", db.officePlanFile);
    try {
      await fs.access(uploaded);
      filePath = uploaded;
      contentType = CONTENT_TYPES[db.officePlanFile.split(".").at(-1) || "svg"] || "application/octet-stream";
    } catch {
      // Если файл пропал, показываем встроенный план.
    }
  }

  const bytes = await fs.readFile(filePath);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
