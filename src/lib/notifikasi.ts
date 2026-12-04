import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// Notifikasi (UT Des 2026, orang tua: "notifikasi yang dapat dibuka kemudian"). Selalu
// disimpan in-app (tabel Notifikasi, lonceng di DashboardShell). Kanal eksternal email &
// WhatsApp OPSIONAL -- aktif otomatis kalau env var-nya diisi & formatnya valid, mati
// diam-diam kalau gak diisi. Biar tim bisa ancang-ancang tanpa ubah kode lagi:
//
//   Email (Resend, https://resend.com):  RESEND_API_KEY, EMAIL_FROM
//   WhatsApp (Meta WhatsApp Cloud API):  WA_PHONE_NUMBER_ID, WA_ACCESS_TOKEN,
//                                        WA_TEMPLATE_NAME, WA_TEMPLATE_LANG (default "id")
//   Opsional:                            APP_BASE_URL (buat link di email/WA)
//
// WA bisnis WAJIB pakai template yg udah di-approve Meta buat pesan yg dimulai bisnis --
// template-nya diasumsikan punya 2 parameter body: {{1}} = judul, {{2}} = isi.
// Kegagalan kanal eksternal cuma di-log, gak pernah menggagalkan request utama, dan
// dikirim lewat after() biar gak memperlambat response.

const emailEnvSchema = z.object({
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_FROM: z
    .string()
    .regex(/^(?:[^<>]+<)?[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>?$/, "format: email@domain atau Nama <email@domain>"),
});

const waEnvSchema = z.object({
  WA_PHONE_NUMBER_ID: z.string().regex(/^\d{5,}$/, "harus angka (Phone number ID dari Meta)"),
  WA_ACCESS_TOKEN: z.string().min(20),
  WA_TEMPLATE_NAME: z.string().regex(/^[a-z0-9_]+$/, "huruf kecil/angka/underscore"),
  WA_TEMPLATE_LANG: z.string().default("id"),
});

type EmailConfig = z.infer<typeof emailEnvSchema>;
type WaConfig = z.infer<typeof waEnvSchema>;

// Var yg sama sekali gak diisi = kanal sengaja dimatikan (gak perlu warning). Diisi tapi
// gak valid = warning sekali di log server, kanal tetap mati.
function bacaKanal<T>(nama: string, schema: z.ZodType<T>, keys: string[]): T | null {
  const raw = Object.fromEntries(keys.map((k) => [k, process.env[k] || undefined]));
  if (Object.values(raw).every((v) => v === undefined)) return null;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    console.warn(
      `[notifikasi] Kanal ${nama} NONAKTIF -- env var tidak lengkap/valid: ` +
        parsed.error.issues.map((i) => `${i.path.join(".")} (${i.message})`).join(", ")
    );
    return null;
  }
  return parsed.data;
}

let kanalCache: { email: EmailConfig | null; wa: WaConfig | null } | null = null;

export function statusKanal() {
  if (!kanalCache) {
    kanalCache = {
      email: bacaKanal("email", emailEnvSchema, ["RESEND_API_KEY", "EMAIL_FROM"]),
      wa: bacaKanal("WhatsApp", waEnvSchema, [
        "WA_PHONE_NUMBER_ID",
        "WA_ACCESS_TOKEN",
        "WA_TEMPLATE_NAME",
        "WA_TEMPLATE_LANG",
      ]),
    };
    console.info(
      `[notifikasi] in-app: aktif, email: ${kanalCache.email ? "aktif" : "nonaktif"}, ` +
        `WhatsApp: ${kanalCache.wa ? "aktif" : "nonaktif"}`
    );
  }
  return kanalCache;
}

// Domain khusus testing (akun seed *.test dll) gak dikirimi email beneran.
function emailBisaDikirim(email: string) {
  return !/\.(test|example|invalid|localhost|local)$/i.test(email);
}

// "0812-0000-0101" / "+62 812..." -> "62812..." (format nomor WA Cloud API).
export function normalisasiNomorWa(no: string): string | null {
  const digit = no.replace(/\D/g, "");
  if (!digit) return null;
  const hasil = digit.startsWith("0") ? `62${digit.slice(1)}` : digit;
  return /^62\d{8,13}$/.test(hasil) ? hasil : null;
}

function tautanAbsolut(tautan?: string | null) {
  if (!tautan) return null;
  const base = process.env.APP_BASE_URL?.replace(/\/$/, "");
  return base ? `${base}${tautan}` : null;
}

async function kirimEmail(cfg: EmailConfig, to: string, judul: string, isi: string, tautan?: string | null) {
  const link = tautanAbsolut(tautan);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: cfg.EMAIL_FROM,
      to: [to],
      subject: `[MBG Digital] ${judul}`,
      text: link ? `${isi}\n\nBuka: ${link}` : isi,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => "")}`);
}

async function kirimWa(cfg: WaConfig, nomor: string, judul: string, isi: string) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${cfg.WA_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.WA_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: nomor,
      type: "template",
      template: {
        name: cfg.WA_TEMPLATE_NAME,
        language: { code: cfg.WA_TEMPLATE_LANG },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: judul },
              { type: "text", text: isi },
            ],
          },
        ],
      },
    }),
  });
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text().catch(() => "")}`);
}

// Simpan notifikasi in-app buat tiap user, lalu (setelah response) coba kirim lewat
// kanal eksternal yg aktif. Panggil dari route handler / server function.
export async function kirimNotifikasi(
  userIds: string[],
  pesan: { judul: string; isi: string; tautan?: string }
) {
  const unik = [...new Set(userIds)];
  if (unik.length === 0) return;

  await prisma.notifikasi.createMany({
    data: unik.map((userId) => ({ userId, judul: pesan.judul, isi: pesan.isi, tautan: pesan.tautan ?? null })),
  });

  const kanal = statusKanal();
  if (!kanal.email && !kanal.wa) return;

  after(async () => {
    const users = await prisma.user.findMany({
      where: { id: { in: unik } },
      select: { email: true, orangtua: { select: { noWa: true } } },
    });
    const tugas: Promise<unknown>[] = [];
    for (const u of users) {
      if (kanal.email && emailBisaDikirim(u.email)) {
        tugas.push(kirimEmail(kanal.email, u.email, pesan.judul, pesan.isi, pesan.tautan));
      }
      const nomor = u.orangtua?.noWa ? normalisasiNomorWa(u.orangtua.noWa) : null;
      if (kanal.wa && nomor) {
        tugas.push(kirimWa(kanal.wa, nomor, pesan.judul, pesan.isi));
      }
    }
    const hasil = await Promise.allSettled(tugas);
    for (const h of hasil) {
      if (h.status === "rejected") console.error("[notifikasi] Gagal kirim kanal eksternal:", h.reason);
    }
  });
}

// --- UT Des 2026 (Tema E): kirim ke KONTAK di luar akun aplikasi -----------------------
// Kepala sekolah (eskalasi kepatuhan) & instansi (alert insiden: Puskesmas, Dinkes,
// Disdik, BGN, SPPG). Cuma kanal eksternal (email/WA) -- mereka gak punya lonceng in-app.
// Mengembalikan kanal yg AKAN dicoba per kontak (buat jejak/audit); pengirimannya tetap
// lewat after() & kegagalan cuma di-log.
export type KontakEksternal = { nama: string; email?: string | null; noWa?: string | null };
export type HasilKirimKontak = { nama: string; kanal: ("email" | "whatsapp")[] };

export function kirimKeKontak(kontak: KontakEksternal[], pesan: { judul: string; isi: string; tautan?: string }) {
  const kanal = statusKanal();
  const rencana = kontak.map((k) => {
    const email = k.email?.trim() && kanal.email && emailBisaDikirim(k.email.trim()) ? k.email.trim() : null;
    const nomor = k.noWa && kanal.wa ? normalisasiNomorWa(k.noWa) : null;
    return { k, email, nomor };
  });
  const hasil: HasilKirimKontak[] = rencana.map(({ k, email, nomor }) => ({
    nama: k.nama,
    kanal: [...(email ? (["email"] as const) : []), ...(nomor ? (["whatsapp"] as const) : [])],
  }));
  const adaYgDikirim = rencana.some((r) => r.email || r.nomor);
  if (adaYgDikirim) {
    after(async () => {
      const tugas: Promise<unknown>[] = [];
      for (const { email, nomor } of rencana) {
        if (email && kanal.email) tugas.push(kirimEmail(kanal.email, email, pesan.judul, pesan.isi, pesan.tautan));
        if (nomor && kanal.wa) tugas.push(kirimWa(kanal.wa, nomor, pesan.judul, pesan.isi));
      }
      const r = await Promise.allSettled(tugas);
      for (const h of r) if (h.status === "rejected") console.error("[notifikasi] Gagal kirim ke kontak:", h.reason);
    });
  }
  return hasil;
}
