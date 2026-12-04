import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hitungKepatuhan } from "@/lib/kepatuhan-server";

// Banner pengingat di portal sekolah (Tema E): kewajiban isi yg belum/terlambat diisi.
export async function GET() {
  const session = await auth();
  if (!session?.user || session.user.role !== "sekolah") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sekolah = await prisma.sekolah.findUnique({ where: { userId: session.user.id }, select: { id: true } });
  if (!sekolah) return NextResponse.json({ error: "Data sekolah tidak ditemukan" }, { status: 404 });
  const [data] = await hitungKepatuhan(new Date(), { sekolahId: sekolah.id });
  return NextResponse.json({ kepatuhan: data ?? null });
}
