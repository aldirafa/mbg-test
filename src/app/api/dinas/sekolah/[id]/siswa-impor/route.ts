import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { imporSchema, prosesImporSiswa } from "@/lib/impor-siswa-server";

// Dinas mengimpor siswa utk sekolah terpilih (Tema E).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user || !["dinas", "admin"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const sekolah = await prisma.sekolah.findUnique({ where: { id }, select: { id: true } });
  if (!sekolah) return NextResponse.json({ error: "Sekolah tidak ditemukan" }, { status: 404 });
  const parsed = imporSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data impor tidak valid" }, { status: 400 });
  return NextResponse.json(await prosesImporSiswa(sekolah.id, parsed.data));
}
