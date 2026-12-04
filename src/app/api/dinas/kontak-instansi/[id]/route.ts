import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kontakInstansiSchema, keData } from "../schema";

async function cekDinas() {
  const session = await auth();
  return !!session?.user && ["dinas", "admin"].includes(session.user.role);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await cekDinas())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = kontakInstansiSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const ada = await prisma.kontakInstansi.findUnique({ where: { id }, select: { id: true } });
  if (!ada) return NextResponse.json({ error: "Kontak tidak ditemukan" }, { status: 404 });
  const kontak = await prisma.kontakInstansi.update({ where: { id }, data: keData(parsed.data) });
  return NextResponse.json({ kontak });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await cekDinas())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const hasil = await prisma.kontakInstansi.deleteMany({ where: { id } });
  if (!hasil.count) return NextResponse.json({ error: "Kontak tidak ditemukan" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
