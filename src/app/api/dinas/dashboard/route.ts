import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { indikatorBulanan, indikatorHarian, indikatorWilayah, type FilterWilayah } from "@/lib/indikator-server";

// Dashboard Dinas 3 tab (Tema E, UT Des 2026) -- indikator resmi tim (src/lib/indikator.ts).
//   ?tab=harian&tanggal=YYYY-MM-DD
//   ?tab=bulanan&bulan=1-12&tahun=YYYY
//   ?tab=wilayah&tahun=YYYY&triwulan=1-4|(kosong=setahun)&kelompok=kabupatenKota|provinsi
// Filter bersama: provinsi, kabupatenKota, jenjang.
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const q = new URL(req.url).searchParams;
  const jenjang = q.get("jenjang");
  const filter: FilterWilayah = {
    provinsi: q.get("provinsi") || undefined,
    kabupatenKota: q.get("kabupatenKota") || undefined,
    jenjang: jenjang === "SD" || jenjang === "SMP" || jenjang === "SMA" ? jenjang : undefined,
  };
  const wib = new Date(Date.now() + 7 * 3600_000);
  const tab = q.get("tab") ?? "harian";

  if (tab === "harian") {
    const tanggal = q.get("tanggal") || wib.toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return NextResponse.json({ error: "Tanggal tidak valid" }, { status: 400 });
    return NextResponse.json(await indikatorHarian(tanggal, filter));
  }
  if (tab === "bulanan") {
    const bulan = Number(q.get("bulan")) || wib.getUTCMonth() + 1;
    const tahun = Number(q.get("tahun")) || wib.getUTCFullYear();
    if (bulan < 1 || bulan > 12 || tahun < 2000 || tahun > 2100) {
      return NextResponse.json({ error: "Bulan/tahun tidak valid" }, { status: 400 });
    }
    return NextResponse.json(await indikatorBulanan(bulan, tahun, filter));
  }
  if (tab === "wilayah") {
    const tahun = Number(q.get("tahun")) || wib.getUTCFullYear();
    const tw = Number(q.get("triwulan"));
    const triwulan = tw >= 1 && tw <= 4 ? tw : null;
    const kelompok = q.get("kelompok") === "provinsi" ? "provinsi" : "kabupatenKota";
    return NextResponse.json(await indikatorWilayah({ tahun, triwulan }, filter, kelompok));
  }
  return NextResponse.json({ error: "Tab tidak dikenal" }, { status: 400 });
}
