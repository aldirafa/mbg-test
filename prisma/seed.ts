import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Password dev/testing buat semua akun seed -- GANTI sebelum pilot beneran jalan.
const DEV_PASSWORD = "mbgdigital2026";

async function main() {
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);

  // 1. Dinas / Admin
  await prisma.user.upsert({
    where: { email: "dinas@mbgdigital.test" },
    update: {},
    create: {
      nama: "Tim Dinas Garut",
      email: "dinas@mbgdigital.test",
      passwordHash,
      role: "dinas",
    },
  });

  // 2. SPPG
  const sppgUser = await prisma.user.upsert({
    where: { email: "sppg@mbgdigital.test" },
    update: {},
    create: {
      nama: "Admin SPPG Melong Asih",
      email: "sppg@mbgdigital.test",
      passwordHash,
      role: "sppg",
    },
  });
  const sppg = await prisma.sppg.upsert({
    where: { userId: sppgUser.id },
    update: {},
    create: {
      userId: sppgUser.id,
      namaSppg: "SPPG Melong Asih",
      alamat: "Jl. Melong Asih, Garut",
      kontak: "0812-0000-0001",
    },
  });

  // 3. Sekolah
  const sekolahUser = await prisma.user.upsert({
    where: { email: "sekolah@mbgdigital.test" },
    update: {},
    create: {
      nama: "Admin SMAN 1 Garut",
      email: "sekolah@mbgdigital.test",
      passwordHash,
      role: "sekolah",
    },
  });
  const sekolah = await prisma.sekolah.upsert({
    where: { userId: sekolahUser.id },
    update: {},
    create: {
      userId: sekolahUser.id,
      namaSekolah: "SMAN 1 Garut",
      alamat: "Jl. Merdeka, Garut",
      sppgId: sppg.id,
      jumlahSiswa: 900,
    },
  });

  // 4. Orangtua + siswa
  const orangtuaUser = await prisma.user.upsert({
    where: { email: "orangtua@mbgdigital.test" },
    update: {},
    create: {
      nama: "Ibu Siti",
      email: "orangtua@mbgdigital.test",
      passwordHash,
      role: "orangtua",
    },
  });
  const orangtua = await prisma.orangtua.upsert({
    where: { userId: orangtuaUser.id },
    update: {},
    create: {
      userId: orangtuaUser.id,
      nama: "Ibu Siti",
      noWa: "0812-0000-0099",
    },
  });

  await prisma.siswa.upsert({
    where: { nisNisn: "1234567890" },
    update: {},
    create: {
      sekolahId: sekolah.id,
      nama: "Bilqis",
      nisNisn: "1234567890",
      kelas: "XI IPA 2",
      orangtuaId: orangtua.id,
    },
  });

  // 5. Akun dummy orangtua tambahan buat testing tim peneliti (permintaan Teh Lingga,
  // 3 Nov) -- masing-masing 1 anak di SMAN 1 Garut.
  const orangtuaDummy = [
    { email: "orangtua1@mbgdigital.test", nama: "Ibu Rina", noWa: "0812-0000-0101", anak: "Aisyah", nisNisn: "1234567891", kelas: "X IPA 1" },
    { email: "orangtua2@mbgdigital.test", nama: "Bapak Dedi", noWa: "0812-0000-0102", anak: "Rizky", nisNisn: "1234567892", kelas: "X IPS 2" },
    { email: "orangtua3@mbgdigital.test", nama: "Ibu Yuni", noWa: "0812-0000-0103", anak: "Nayla", nisNisn: "1234567893", kelas: "XI IPA 1" },
    { email: "orangtua4@mbgdigital.test", nama: "Bapak Asep", noWa: "0812-0000-0104", anak: "Fajar", nisNisn: "1234567894", kelas: "XI IPS 1" },
    { email: "orangtua5@mbgdigital.test", nama: "Ibu Lilis", noWa: "0812-0000-0105", anak: "Salsa", nisNisn: "1234567895", kelas: "XII IPA 3" },
    { email: "orangtua6@mbgdigital.test", nama: "Bapak Hendra", noWa: "0812-0000-0106", anak: "Dimas", nisNisn: "1234567896", kelas: "XII IPS 2" },
  ];

  for (const d of orangtuaDummy) {
    const user = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: { nama: d.nama, email: d.email, passwordHash, role: "orangtua" },
    });
    const ortu = await prisma.orangtua.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, nama: d.nama, noWa: d.noWa },
    });
    await prisma.siswa.upsert({
      where: { nisNisn: d.nisNisn },
      update: {},
      create: {
        sekolahId: sekolah.id,
        nama: d.anak,
        nisNisn: d.nisNisn,
        kelas: d.kelas,
        orangtuaId: ortu.id,
      },
    });
  }

  // 6. Siswa tambahan tanpa akun orangtua -- buat uji coba Suara Anak ke ~8 anak
  // (7 siswa di atas + 1 ini).
  await prisma.siswa.upsert({
    where: { nisNisn: "1234567897" },
    update: {},
    create: {
      sekolahId: sekolah.id,
      nama: "Putri",
      nisNisn: "1234567897",
      kelas: "X IPA 2",
    },
  });

  // 7. Contoh bank menu SPPG yg sudah disetujui ahli gizi (Tema D, UT Des 2026) supaya
  // rencana bulanan & unggah menu bisa langsung dicoba. Bank menu default dari tim akan
  // menggantikan contoh ini. Foto referensi dikosongkan -- unggah lewat "Buat versi baru".
  const contohBank = [
    {
      nama: "Nasi, Ayam Goreng, Tumis Kangkung, Pisang",
      untukWaktu: "siang" as const,
      items: [
        { namaMenu: "Nasi putih", sumber: "karbohidrat" as const, energi: 180, karbohidrat: 40, lemak: 0.3, proteinHewani: 0, proteinNabati: 3.4 },
        { namaMenu: "Ayam goreng", sumber: "protein" as const, energi: 160, karbohidrat: 2, lemak: 9, proteinHewani: 18, proteinNabati: 0 },
        { namaMenu: "Tumis kangkung", sumber: "energi" as const, energi: 45, karbohidrat: 5, lemak: 2.5, proteinHewani: 0, proteinNabati: 2 },
        { namaMenu: "Pisang", sumber: "energi" as const, energi: 90, karbohidrat: 23, lemak: 0.3, proteinHewani: 0, proteinNabati: 1.1 },
      ],
    },
    {
      nama: "Nasi, Telur Balado, Tempe Goreng, Sayur Bayam, Jeruk",
      untukWaktu: "siang" as const,
      items: [
        { namaMenu: "Nasi putih", sumber: "karbohidrat" as const, energi: 180, karbohidrat: 40, lemak: 0.3, proteinHewani: 0, proteinNabati: 3.4 },
        { namaMenu: "Telur balado", sumber: "protein" as const, energi: 110, karbohidrat: 3, lemak: 8, proteinHewani: 7, proteinNabati: 0 },
        { namaMenu: "Tempe goreng", sumber: "protein" as const, energi: 100, karbohidrat: 4, lemak: 6, proteinHewani: 0, proteinNabati: 8 },
        { namaMenu: "Sayur bayam", sumber: "energi" as const, energi: 30, karbohidrat: 4, lemak: 0.5, proteinHewani: 0, proteinNabati: 2 },
        { namaMenu: "Jeruk", sumber: "energi" as const, energi: 45, karbohidrat: 11, lemak: 0.1, proteinHewani: 0, proteinNabati: 0.9 },
      ],
    },
    {
      nama: "Bubur Kacang Hijau, Roti Isi Telur, Susu",
      untukWaktu: "pagi" as const,
      items: [
        { namaMenu: "Bubur kacang hijau", sumber: "karbohidrat" as const, energi: 150, karbohidrat: 28, lemak: 1, proteinHewani: 0, proteinNabati: 7 },
        { namaMenu: "Roti isi telur", sumber: "protein" as const, energi: 200, karbohidrat: 25, lemak: 7, proteinHewani: 7, proteinNabati: 3 },
        { namaMenu: "Susu UHT", sumber: "protein" as const, energi: 120, karbohidrat: 12, lemak: 6, proteinHewani: 6, proteinNabati: 0 },
      ],
    },
  ];
  for (const b of contohBank) {
    const ada = await prisma.bankMenu.findFirst({ where: { sppgId: sppg.id, nama: b.nama } });
    if (ada) continue;
    const dibuat = await prisma.bankMenu.create({
      data: {
        sppgId: sppg.id,
        nama: b.nama,
        untukWaktu: b.untukWaktu,
        deskripsi: "Contoh bank menu (seed)",
        status: "disetujui",
        diputuskanOlehNama: "Ahli Gizi (contoh)",
        diputuskanAt: new Date(),
        items: { create: b.items.map((it, i) => ({ ...it, siklus: i + 1 })) },
      },
    });
    await prisma.riwayatBankMenu.create({
      data: {
        bankMenuId: dibuat.id,
        status: "disetujui",
        catatan: "Contoh data seed",
        olehNama: "Ahli Gizi (contoh)",
        snapshot: { nama: b.nama, items: b.items.map((i) => i.namaMenu) },
      },
    });
  }

  console.log("Seed selesai. Akun buat login (password sama semua):");
  console.log(`  Password: ${DEV_PASSWORD}`);
  console.log("  dinas@mbgdigital.test     (Dinas/Admin)");
  console.log("  sppg@mbgdigital.test      (SPPG Melong Asih)");
  console.log("  sekolah@mbgdigital.test   (SMAN 1 Garut)");
  console.log("  orangtua@mbgdigital.test  (Ibu Siti, anak: Bilqis)");
  for (const d of orangtuaDummy) {
    console.log(`  ${d.email.padEnd(26)}(${d.nama}, anak: ${d.anak})`);
  }
  console.log("NIS/NISN buat Suara Anak: 1234567890 s.d. 1234567897");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
