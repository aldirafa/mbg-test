import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sppgSesi } from "@/lib/bank-menu-server";
import { hashPin, POLA_PIN, verifikasiPinAhliGizi } from "@/lib/ahli-gizi-server";

const schema = z.object({
  namaAhliGizi: z.string().trim().min(3, "Nama ahli gizi minimal 3 huruf").max(100),
  pinBaru: z.string().regex(POLA_PIN, "PIN harus 6 angka"),
  pinLama: z.string().optional(),
});

// Atur PIN Mode Ahli Gizi pertama kali, atau ganti (wajib PIN lama). Lupa PIN -> Dinas reset.
export async function POST(req: Request) {
  const sppg = await sppgSesi();
  if (!sppg) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });

  if (sppg.pinAhliGiziHash) {
    const cek = await verifikasiPinAhliGizi(sppg.id, parsed.data.pinLama);
    if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: cek.status });
  }
  await prisma.sppg.update({
    where: { id: sppg.id },
    data: {
      namaAhliGizi: parsed.data.namaAhliGizi,
      pinAhliGiziHash: await hashPin(parsed.data.pinBaru),
      pinGagal: 0,
      pinTerkunciSampai: null,
    },
  });
  return NextResponse.json({ ok: true });
}
