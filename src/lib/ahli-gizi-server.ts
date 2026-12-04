import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

// PIN "Mode Ahli Gizi" (Tema D, UT Des 2026). Jawaban tim: ahli gizi internal SPPG, 1 SPPG
// 1 akun -- jadi persetujuan bank menu dilakukan dari akun SPPG yg sama, tapi dilindungi PIN
// terpisah supaya staf operasional gak bisa menyetujui sendiri. Lupa PIN -> Dinas reset.

export const POLA_PIN = /^\d{6}$/;
const MAKS_GAGAL = 5;
const KUNCI_MENIT = 15;

export type HasilPin = { ok: true } | { ok: false; status: number; error: string };

export async function verifikasiPinAhliGizi(sppgId: string, pin: unknown): Promise<HasilPin> {
  const sppg = await prisma.sppg.findUnique({
    where: { id: sppgId },
    select: { pinAhliGiziHash: true, pinGagal: true, pinTerkunciSampai: true },
  });
  if (!sppg?.pinAhliGiziHash) {
    return { ok: false, status: 409, error: "PIN ahli gizi belum diatur. Atur dulu di tab Verifikasi Ahli Gizi." };
  }
  if (sppg.pinTerkunciSampai && sppg.pinTerkunciSampai > new Date()) {
    const menit = Math.ceil((sppg.pinTerkunciSampai.getTime() - Date.now()) / 60000);
    return { ok: false, status: 429, error: `Terlalu banyak PIN salah. Coba lagi ${menit} menit lagi.` };
  }
  const cocok = typeof pin === "string" && POLA_PIN.test(pin) && (await bcrypt.compare(pin, sppg.pinAhliGiziHash));
  if (!cocok) {
    const gagal = sppg.pinGagal + 1;
    await prisma.sppg.update({
      where: { id: sppgId },
      data:
        gagal >= MAKS_GAGAL
          ? { pinGagal: 0, pinTerkunciSampai: new Date(Date.now() + KUNCI_MENIT * 60000) }
          : { pinGagal: gagal },
    });
    return {
      ok: false,
      status: 403,
      error:
        gagal >= MAKS_GAGAL
          ? `PIN salah ${MAKS_GAGAL}x. Mode Ahli Gizi dikunci ${KUNCI_MENIT} menit.`
          : `PIN salah (sisa ${MAKS_GAGAL - gagal} percobaan).`,
    };
  }
  if (sppg.pinGagal > 0 || sppg.pinTerkunciSampai) {
    await prisma.sppg.update({ where: { id: sppgId }, data: { pinGagal: 0, pinTerkunciSampai: null } });
  }
  return { ok: true };
}

export function hashPin(pin: string) {
  return bcrypt.hash(pin, 10);
}
