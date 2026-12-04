#!/usr/bin/env node
// Uji beban sederhana (UT Des 2026, pakar: "uji beban dan uji kinerja pada skenario akses
// serentak yang realistis ... pantau waktu respons & kegagalan simpan/kirim").
//
// Pakai:  bun run uji-beban -- --base http://localhost:3000 --pengguna 200 --durasi 30
//   --base      URL aplikasi (default http://localhost:3000)
//   --pengguna  jumlah pengguna virtual serentak (default 100)
//   --durasi    lama uji per skenario, detik (default 20)
//   --password  password akun seed (default mbgdigital2026)
//
// Akun yg dipakai = akun seed (prisma/seed.ts). JANGAN arahkan ke server produksi tanpa
// izin: skenario "Suara Anak" & "konfirmasi ortu" MENULIS data.
// Hasil: p50/p95/p99 waktu respons, throughput, & persentase gagal per skenario.

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith("--") ? [...acc, [a.slice(2), arr[i + 1]]] : acc), [])
);
const BASE = (args.base ?? "http://localhost:3000").replace(/\/$/, "");
const PENGGUNA = Number(args.pengguna ?? 100);
const DURASI = Number(args.durasi ?? 20);
const PASSWORD = args.password ?? "mbgdigital2026";

// Set-Cookie -> "nama=nilai" per nama; kalau nama sama muncul >1x (proxy & route handler
// sama-sama nyetel csrf-token), yg TERAKHIR menang -- sama kayak perilaku browser.
function cookieJar(setCookies) {
  const map = new Map();
  for (const c of setCookies) {
    const pasangan = c.split(";")[0];
    map.set(pasangan.slice(0, pasangan.indexOf("=")), pasangan);
  }
  return [...map.values()];
}

// Login lewat alur credentials Auth.js -> ambil cookie sesi.
async function login(email) {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const jar = cookieJar(csrfRes.headers.getSetCookie());
  const res = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jar.join("; ") },
    body: new URLSearchParams({ csrfToken, email, password: PASSWORD, callbackUrl: BASE }),
  });
  const sesi = cookieJar(res.headers.getSetCookie()).filter((c) => c.includes("session-token"));
  if (sesi.length === 0) throw new Error(`Login gagal untuk ${email} (status ${res.status})`);
  return [...jar, ...sesi].join("; ");
}

function persentil(sorted, p) {
  if (sorted.length === 0) return NaN;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

async function jalankan(nama, buatRequest) {
  const waktu = [];
  let gagal = 0;
  let gagalJaringan = 0; // gak dapat response sama sekali (gak masuk daftar waktu)
  const kodeGagal = {};
  const selesai = Date.now() + DURASI * 1000;
  async function pengguna(i) {
    while (Date.now() < selesai) {
      const t0 = performance.now();
      try {
        const res = await buatRequest(i);
        await res.arrayBuffer();
        waktu.push(performance.now() - t0);
        // 409 = duplikat yg memang ditolak sistem (perilaku benar, bukan kegagalan server).
        if (res.status >= 500 || (res.status >= 400 && res.status !== 409)) {
          gagal++;
          kodeGagal[res.status] = (kodeGagal[res.status] ?? 0) + 1;
        }
      } catch (e) {
        gagal++;
        gagalJaringan++;
        const kode = e.cause?.code ?? "jaringan";
        kodeGagal[kode] = (kodeGagal[kode] ?? 0) + 1;
      }
    }
  }
  await Promise.all(Array.from({ length: PENGGUNA }, (_, i) => pengguna(i)));
  waktu.sort((a, b) => a - b);
  const total = waktu.length + gagalJaringan;
  return {
    skenario: nama,
    request: total,
    "req/detik": Math.round(total / DURASI),
    "p50 ms": Math.round(persentil(waktu, 50)),
    "p95 ms": Math.round(persentil(waktu, 95)),
    "p99 ms": Math.round(persentil(waktu, 99)),
    "gagal %": total ? ((gagal / total) * 100).toFixed(2) : "0",
    "kode gagal": Object.entries(kodeGagal).map(([k, v]) => `${k}×${v}`).join(" ") || "-",
  };
}

const ortu = await login("orangtua1@mbgdigital.test");
const sekolah = await login("sekolah@mbgdigital.test");
const dinas = await login("dinas@mbgdigital.test");
const NIS = Array.from({ length: 8 }, (_, i) => String(1234567890 + i));

console.log(`Uji beban ${BASE} -- ${PENGGUNA} pengguna serentak, ${DURASI} detik per skenario\n`);
const hasil = [];
const skenario = [
  ["Ortu: beranda (menu hari ini)", () => fetch(`${BASE}/api/orangtua/menu-hari-ini`, { headers: { Cookie: ortu } })],
  ["Ortu: notifikasi (polling lonceng)", () => fetch(`${BASE}/api/notifikasi`, { headers: { Cookie: ortu } })],
  ["Sekolah: daftar distribusi", () => fetch(`${BASE}/api/sekolah/distribusi`, { headers: { Cookie: sekolah } })],
  ["Dinas: statistik bulanan", () => fetch(`${BASE}/api/dinas/analitik`, { headers: { Cookie: dinas } })],
  ["Publik: transparansi", () => fetch(`${BASE}/api/publik/stats`)],
  // Tema E: dashboard indikator 3 tab + panel kepatuhan (agregasi terberat).
  ["Dinas: indikator harian", () => fetch(`${BASE}/api/dinas/dashboard?tab=harian`, { headers: { Cookie: dinas } })],
  ["Dinas: indikator bulanan", () => fetch(`${BASE}/api/dinas/dashboard?tab=bulanan`, { headers: { Cookie: dinas } })],
  ["Dinas: capaian antarwilayah (setahun)", () => fetch(`${BASE}/api/dinas/dashboard?tab=wilayah&triwulan=0`, { headers: { Cookie: dinas } })],
  ["Dinas: kepatuhan sekolah", () => fetch(`${BASE}/api/dinas/kepatuhan`, { headers: { Cookie: dinas } })],
  ["Publik: indikator bulanan", () => fetch(`${BASE}/api/publik/stats?tab=bulanan`)],
  [
    "Suara Anak: kirim (tulis DB)",
    (i) =>
      fetch(`${BASE}/api/anak/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nisNisn: NIS[i % NIS.length],
          penilaian: "suka",
          alasanSuka: ["rasa_enak"],
          kondisiHabis: "habis",
          kondisiKemasan: "bersih_rapi",
        }),
      }),
  ],
];
for (const [nama, fn] of skenario) {
  process.stdout.write(`- ${nama} ... `);
  const h = await jalankan(nama, fn);
  console.log(`p95 ${h["p95 ms"]} ms, gagal ${h["gagal %"]}%`);
  hasil.push(h);
}
console.log();
console.table(hasil);
