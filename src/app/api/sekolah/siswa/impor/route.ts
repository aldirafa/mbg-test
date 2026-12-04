import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { imporSchema, prosesImporSiswa } from "@/lib/impor-siswa-server";

// Sekolah mengimpor siswanya sendiri (Tema E). Body: { simpan, siswa: [...] } hasil parsing
// Excel/CSV di browser (src/lib/impor-siswa.ts).
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id }, select: { id: true } });
  if (!sekolah) return NextResponse.json({ error: "Data sekolah tidak ditemukan" }, { status: 404 });
  const parsed = imporSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data impor tidak valid" }, { status: 400 });
  return NextResponse.json(await prosesImporSiswa(sekolah.id, parsed.data));
}
