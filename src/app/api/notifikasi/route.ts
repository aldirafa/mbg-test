import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Notifikasi in-app milik user yg login (semua peran) -- lonceng di DashboardShell.
// GET: 30 terbaru + jumlah belum dibaca. PATCH: tandai dibaca ({ id } atau { semua: true }).
export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [notifikasi, belumDibaca] = await Promise.all([
    prisma.notifikasi.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.notifikasi.count({ where: { userId: session.user.id, dibacaAt: null } }),
  ]);
  return NextResponse.json({ notifikasi, belumDibaca });
}

const bodySchema = z.union([z.object({ id: z.string() }), z.object({ semua: z.literal(true) })]);

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  await prisma.notifikasi.updateMany({
    where: {
      userId: session.user.id,
      dibacaAt: null,
      ...("id" in parsed.data ? { id: parsed.data.id } : {}),
    },
    data: { dibacaAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
