import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { kontakInstansiSchema, keData } from "./schema";

async function cekDinas() {
  const session = await auth();
  return !!session?.user && ["dinas", "admin"].includes(session.user.role);
}

export async function GET() {
  if (!(await cekDinas())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const kontak = await prisma.kontakInstansi.findMany({ orderBy: [{ aktif: "desc" }, { instansi: "asc" }, { nama: "asc" }] });
  return NextResponse.json({ kontak });
}

export async function POST(req: Request) {
  if (!(await cekDinas())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = kontakInstansiSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const kontak = await prisma.kontakInstansi.create({ data: keData(parsed.data) });
  return NextResponse.json({ kontak }, { status: 201 });
}
