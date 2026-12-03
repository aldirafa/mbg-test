// Teks penjelasan tujuan & batas penggunaan data anak, plus arti pilihan persetujuan
// (UT Des 2026, pakar: "penjelasan ringkas sebelum konfirmasi: data apa yang ditampilkan,
// untuk apa digunakan, siapa yang dapat melihat/mengelolanya, dan apa yang perlu dilakukan
// orang tua"). DRAFT dari tim developer -- perlu direview tim peneliti/etik sebelum
// dipakai beneran, lihat docs/pertanyaan-tim-tema-a.md. Ubah teksnya di sini aja.

export const INFO_PENGGUNAAN_DATA: { judul: string; poin: string[] }[] = [
  {
    judul: "Data apa yang ditampilkan",
    poin: [
      "Identitas anak (nama, kelas, sekolah) diisi oleh sekolah. Orang tua cukup memeriksa kebenarannya.",
      "Nomor HP, kesediaan ikut program, serta alergi/kebutuhan khusus anak diisi oleh orang tua.",
      "Menu harian, konfirmasi penerimaan, pengaduan, dan jawaban Suara Anak dicatat selama program berjalan.",
    ],
  },
  {
    judul: "Untuk apa data digunakan",
    poin: [
      "Menyiapkan makanan yang aman bagi anak, termasuk menu pengganti untuk anak dengan alergi atau kebutuhan khusus.",
      "Memantau apakah makanan diterima anak dengan baik, tepat waktu, dan sesuai standar.",
      "Menindaklanjuti pengaduan dan memperbaiki pelaksanaan program.",
      "Suara Anak: anak boleh (tidak wajib) memberi pendapat tentang makanan. Jawabannya dipakai untuk memperbaiki menu dan tidak memengaruhi nilai atau penilaian anak di sekolah.",
    ],
  },
  {
    judul: "Siapa yang dapat melihat",
    poin: [
      "Orang tua: data anaknya sendiri, termasuk jawaban Suara Anak anaknya.",
      "Sekolah dan SPPG: rekap jumlah tanpa nama (alergi/kebutuhan khusus dan ringkasan Suara Anak).",
      "Sekolah juga melihat nama anak yang tidak ikut program, serta status sudah/belum mengisi Suara Anak (tanpa isi jawabannya).",
      "Dinas: rekap dan pengaduan untuk pengawasan. Identitas anak di Suara Anak hanya dapat dilihat admin.",
      "Publik: hanya angka gabungan di halaman Transparansi, tanpa data pribadi.",
    ],
  },
  {
    judul: "Yang perlu dilakukan orang tua",
    poin: [
      "Periksa identitas anak. Jika ada yang salah, kirim pengaduan dengan kategori “Data anak tidak sesuai”.",
      "Isi kesediaan dan kebutuhan khusus anak, lalu perbarui jika ada perubahan.",
      "Konfirmasi penerimaan makanan dan kirim pengaduan bila ada masalah.",
    ],
  },
];

export const BATAS_PENGGUNAAN_DATA =
  "Konfirmasi dan persetujuan ini hanya berlaku untuk Program Makan Bergizi Gratis. Data anak tidak dibagikan " +
  "di luar pihak di atas dan tidak digunakan untuk keperluan lain.";

// Arti tiap pilihan kesediaan (UT Des 2026: "belum terlihat jelas apa makna pilihan
// bersedia/tidak bersedia, termasuk apakah keputusan dapat diperbarui").
export const ARTI_PILIHAN_KESEDIAAN = {
  bersedia:
    "Anak menerima makanan MBG di sekolah. Data alergi/kebutuhan khusus dipakai untuk menyiapkan menu yang aman.",
  tidak:
    "Anak tidak diikutsertakan dalam pembagian makanan MBG. Anda tetap dapat melihat informasi menu dan mengirim pengaduan.",
  perubahan:
    "Keputusan ini dapat diubah kapan saja lewat tab “Profil Anak”. Setiap perubahan dicatat beserta tanggalnya.",
};
