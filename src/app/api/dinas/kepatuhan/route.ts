import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { hitungKepatuhan } from "@/lib/kepatuhan-server";

// Panel Kepatuhan Dinas (Tema E): status Lengkap / Belum diisi / Terlambat per sekolah,
// supaya laporan kosong tidak terbaca sebagai "tidak ada masalah".
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(req.url);
  const data = await hitungKepatuhan(new Date(), {
    provinsi: url.searchParams.get("provinsi") || undefined,
    kabupatenKota: url.searchParams.get("kabupatenKota") || undefined,
  });
  return NextResponse.json({ sekolah: data });
}
