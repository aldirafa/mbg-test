import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { jalankanPengingat } from "@/lib/kepatuhan-server";

// Pengingat kepatuhan berjenjang (Tema E, UT Des 2026). Dipanggil tiap jam oleh GitHub
// Actions (.github/workflows/kepatuhan.yml) -- Vercel Hobby cuma boleh cron harian.
// Auth: header "Authorization: Bearer <CRON_SECRET>". Tanpa CRON_SECRET di env -> 503.
function sah(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  const header = req.headers.get("authorization") ?? "";
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handle(req: Request) {
  const ok = sah(req);
  if (ok === null) return NextResponse.json({ error: "CRON_SECRET belum diatur di server" }, { status: 503 });
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const hasil = await jalankanPengingat();
  return NextResponse.json({ ok: true, ...hasil });
}

export const GET = handle;
export const POST = handle;
