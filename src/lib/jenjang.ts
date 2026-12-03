// Jenjang terdaftar sekolah (UT Des 2026, pakar: "batasi pilihan jenjang berdasarkan data
// registrasi sekolah ... hindari pilihan default yang tidak sesuai"). Diatur Dinas, sekolah
// cuma lihat read-only. Sekolah.jenjang = jenjang utama; Sekolah.jenjangList = semua
// jenjang terdaftar (yayasan multi-jenjang).
export type Jenjang = "SD" | "SMP" | "SMA";

export const SEMUA_JENJANG: Jenjang[] = ["SD", "SMP", "SMA"];

export function jenjangTerdaftar(s: { jenjang: Jenjang; jenjangList: Jenjang[] }): Jenjang[] {
  const set = new Set<Jenjang>([s.jenjang, ...s.jenjangList]);
  return SEMUA_JENJANG.filter((j) => set.has(j));
}
