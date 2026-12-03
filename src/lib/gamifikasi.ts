// Gamifikasi partisipasi Suara Anak (UT Des 2026, Tema C; usulan anak: poin, karakter,
// level, kompetisi antarkelas -- keputusan user: gamifikasi penuh). Prinsip (pakar):
// reward TIDAK boleh jadi tekanan atau mempengaruhi isi jawaban, jadi:
// - poin dihitung dari PARTISIPASI saja (1 pengisian = POIN_PER_ISI, apa pun jawabannya,
//   kritik dapat poin yg sama), dihitung dari jumlah entri -- gak disimpan terpisah;
// - papan antarkelas pakai % partisipasi kelas (adil utk kelas kecil/besar), bukan isi
//   jawaban, & gak menampilkan nama anak.

export const POIN_PER_ISI = 10;

export type Level = { min: number; nama: string; karakter: string; deskripsi: string };

// `min` = jumlah pengisian minimal.
export const LEVEL: Level[] = [
  { min: 0, nama: "Tunas", karakter: "🌱", deskripsi: "Baru mulai bersuara" },
  { min: 3, nama: "Penjelajah Rasa", karakter: "🥕", deskripsi: "Sudah 3x berbagi pendapat" },
  { min: 10, nama: "Detektif Gizi", karakter: "🔍", deskripsi: "Sudah 10x berbagi pendapat" },
  { min: 25, nama: "Juri Menu", karakter: "🏅", deskripsi: "Sudah 25x berbagi pendapat" },
  { min: 50, nama: "Duta Makan Sehat", karakter: "🏆", deskripsi: "Sudah 50x berbagi pendapat" },
];

export function hitungLevel(jumlahIsi: number) {
  let idx = 0;
  for (let i = 0; i < LEVEL.length; i++) if (jumlahIsi >= LEVEL[i].min) idx = i;
  const sekarang = LEVEL[idx];
  const berikut = LEVEL[idx + 1] ?? null;
  return {
    poin: jumlahIsi * POIN_PER_ISI,
    jumlahIsi,
    level: idx + 1,
    ...sekarang,
    berikut: berikut ? { nama: berikut.nama, karakter: berikut.karakter, kurang: berikut.min - jumlahIsi } : null,
  };
}

export type BarisPapanKelas = { kelas: string; peserta: number; total: number; persen: number };

// Papan partisipasi antarkelas: % siswa yg sudah mengisi di periode ini.
export function susunPapanKelas(
  siswa: { kelas: string | null }[],
  sudahIsiPerKelas: Record<string, number>
): BarisPapanKelas[] {
  const total: Record<string, number> = {};
  for (const s of siswa) {
    const k = s.kelas ?? "Tanpa kelas";
    total[k] = (total[k] ?? 0) + 1;
  }
  return Object.entries(total)
    .map(([kelas, n]) => {
      const peserta = sudahIsiPerKelas[kelas] ?? 0;
      return { kelas, peserta, total: n, persen: Math.round((peserta / n) * 100) };
    })
    .sort((a, b) => b.persen - a.persen || a.kelas.localeCompare(b.kelas));
}
