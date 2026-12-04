// Impor data siswa dari Excel/CSV (UT Des 2026, Tema E). Jawaban tim: "import Excel/CSV
// mengikuti struktur Dapodik; data orang tua wajib diverifikasi sekolah" -> yg diimpor hanya
// data siswa (nama, NISN/NIPD, rombel/kelas); data orang tua TIDAK diimpor.
// Modul murni (tanpa prisma) -> dipakai di klien (preview) & server (validasi ulang).

export const MAKS_BARIS_IMPOR = 2000;

export type BarisImpor = { baris: number; nama: string; nisNisn: string; kelas: string | null };
export type MasalahImpor = { baris: number; pesan: string };

// Nama kolom yg dikenali (huruf kecil, tanpa spasi/titik). Ekspor peserta didik Dapodik:
// "Nama", "NIPD", "JK", "NISN", "Tempat Lahir", "Tanggal Lahir", ..., "Rombel Saat Ini".
const ALIAS: Record<"nama" | "nisn" | "nipd" | "kelas", string[]> = {
  nama: ["nama", "namasiswa", "namapesertadidik", "namalengkap"],
  nisn: ["nisn"],
  nipd: ["nipd", "nis", "nisnisn", "nomorinduk"],
  kelas: ["rombelsaatini", "rombel", "kelas", "rombonganbelajar", "tingkatpendidikan"],
};

export const KOLOM_TEMPLATE = ["Nama", "NISN", "NIPD", "JK", "Rombel Saat Ini", "Tanggal Lahir"];
export const TEMPLATE_CSV =
  KOLOM_TEMPLATE.join(",") +
  "\n" +
  ["Ahmad Fauzi,0091234561,2024001,L,Kelas 1A,2017-05-12", "Siti Aminah,0091234562,2024002,P,Kelas 1A,2017-08-03"].join("\n") +
  "\n";

function kunci(s: unknown) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

type Sel = string | number | boolean | Date | null | undefined;

// Nilai sel -> teks. NISN 10 digit sering terbaca angka di Excel (nol depan hilang): bila
// sel ANGKA di kolom NISN, dipad kembali ke 10 digit.
function teks(v: Sel, padNisn = false): string {
  if (v == null) return "";
  if (typeof v === "number") {
    const s = Number.isInteger(v) ? String(v) : String(v);
    return padNisn && /^\d{1,10}$/.test(s) ? s.padStart(10, "0") : s;
  }
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
}

// Cari baris header di 15 baris pertama (ekspor Dapodik punya judul di atas tabel).
export function petakanKolom(rows: Sel[][]):
  | { ok: true; header: number; idx: { nama: number; nisn: number; nipd: number; kelas: number } }
  | { ok: false; pesan: string } {
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const ks = rows[r].map(kunci);
    const cari = (al: string[]) => ks.findIndex((k) => al.includes(k));
    const idx = { nama: cari(ALIAS.nama), nisn: cari(ALIAS.nisn), nipd: cari(ALIAS.nipd), kelas: cari(ALIAS.kelas) };
    if (idx.nama >= 0 && (idx.nisn >= 0 || idx.nipd >= 0)) return { ok: true, header: r, idx };
  }
  return {
    ok: false,
    pesan: `Kolom wajib tidak ditemukan. Minimal ada kolom "Nama" dan "NISN" (atau "NIPD"), sesuai ekspor Dapodik. Unduh template untuk contoh.`,
  };
}

export function validasiBaris(rows: Sel[][]): { data: BarisImpor[]; masalah: MasalahImpor[]; error?: string } {
  const peta = petakanKolom(rows);
  if (!peta.ok) return { data: [], masalah: [], error: peta.pesan };
  const { header, idx } = peta;
  const data: BarisImpor[] = [];
  const masalah: MasalahImpor[] = [];
  const dilihat = new Map<string, number>();
  for (let r = header + 1; r < rows.length; r++) {
    const row = rows[r];
    const baris = r + 1; // nomor baris seperti di Excel
    const nama = teks(row[idx.nama]).replace(/\s+/g, " ");
    const nisn = idx.nisn >= 0 ? teks(row[idx.nisn], true).replace(/\s/g, "") : "";
    const nipd = idx.nipd >= 0 ? teks(row[idx.nipd]).replace(/\s/g, "") : "";
    const kelas = idx.kelas >= 0 ? teks(row[idx.kelas]) : "";
    if (!nama && !nisn && !nipd) continue; // baris kosong
    if (!nama) {
      masalah.push({ baris, pesan: "Nama kosong" });
      continue;
    }
    if (nama.length > 120) {
      masalah.push({ baris, pesan: "Nama terlalu panjang (maks 120 karakter)" });
      continue;
    }
    if (nisn && !/^\d{10}$/.test(nisn)) {
      masalah.push({ baris, pesan: `NISN "${nisn}" harus 10 digit angka` });
      continue;
    }
    const id = nisn || nipd;
    if (!id) {
      masalah.push({ baris, pesan: "NISN dan NIPD kosong" });
      continue;
    }
    if (id.length > 30) {
      masalah.push({ baris, pesan: "NIPD terlalu panjang" });
      continue;
    }
    const dup = dilihat.get(id);
    if (dup) {
      masalah.push({ baris, pesan: `NISN/NIPD ${id} ganda dengan baris ${dup}` });
      continue;
    }
    dilihat.set(id, baris);
    data.push({ baris, nama, nisNisn: id, kelas: kelas ? kelas.slice(0, 60) : null });
  }
  if (data.length + masalah.length > MAKS_BARIS_IMPOR) {
    return { data: [], masalah: [], error: `Maksimal ${MAKS_BARIS_IMPOR} siswa per impor. Pecah file per rombel.` };
  }
  if (!data.length && !masalah.length) return { data, masalah, error: "Tidak ada baris data di bawah header." };
  return { data, masalah };
}

// Parser CSV sederhana (RFC 4180: kutip ganda, "" di dalam kutip). Pemisah koma atau
// titik koma (Excel berbahasa Indonesia menyimpan CSV dgn ";") dideteksi dari baris pertama.
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, "");
  const pertama = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = (pertama.match(/;/g)?.length ?? 0) > (pertama.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let kutip = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (kutip) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else kutip = false;
      } else cell += c;
      continue;
    }
    if (c === '"') kutip = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
