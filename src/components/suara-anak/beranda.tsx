"use client";

import { Badge, Body1, Caption1, ProgressBar, Subtitle2, Text } from "@fluentui/react-components";
import { MegaphoneRegular, PeopleTeamRegular, TrophyRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { formatTanggalPendek } from "@/lib/format";
import { AGREGAT_MIN, type RingkasanSuaraAnak } from "@/lib/suara-anak-agregat";
import type { BarisPapanKelas, hitungLevel } from "@/lib/gamifikasi";

export type GamifikasiData = ReturnType<typeof hitungLevel>;

export type MenuAnak = {
  tanggal: string | null;
  untukWaktu: string | null;
  fotoUrl: string | null;
  komponen: string[];
  energi: number;
  protein: number;
};

function tanggalWib(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
}

// Menu yg dinilai + foto + gizi ringkas bahasa anak (anak: "foto membantu membandingkan
// klaim gizi & porsi dgn makanan yg benar-benar diterima"; gak perlu memotret sendiri).
export function KartuMenuAnak({ menu, mode }: { menu: MenuAnak[]; mode: "harian" | "mingguan" }) {
  if (menu.length === 0) {
    return (
      <SectionCard title={mode === "mingguan" ? "Menu minggu ini" : "Menu hari ini"}>
        <Body1 className="text-fg3">Belum ada menu yang tercatat.</Body1>
      </SectionCard>
    );
  }
  return (
    <SectionCard title={mode === "mingguan" ? "Menu minggu ini" : "Menu yang kamu nilai"}>
      <div className="flex flex-col gap-3">
        {menu.map((m, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-fluent-l bg-bg2 p-3">
            {m.tanggal && (
              <Caption1 className="text-fg3">
                {tanggalWib(m.tanggal)}
                {m.untukWaktu ? ` · makan ${m.untukWaktu}` : ""}
              </Caption1>
            )}
            {m.fotoUrl && mode === "harian" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={m.fotoUrl}
                alt={`Foto menu: ${m.komponen.join(", ")}`}
                className="max-h-64 w-full rounded-fluent-m border border-stroke2 bg-bg3 object-contain"
              />
            )}
            <Text weight="semibold">{m.komponen.join(", ") || "Menu"}</Text>
            {m.energi > 0 && (
              <Caption1 className="text-fg2">
                ⚡ Energi {m.energi} kkal · 💪 Protein {m.protein} g
              </Caption1>
            )}
          </div>
        ))}
        <Caption1 className="text-fg3">Nilai gizi dari SPPG, belum diperiksa ahli gizi.</Caption1>
      </div>
    </SectionCard>
  );
}

// Progres gamifikasi -- dari PARTISIPASI saja (src/lib/gamifikasi.ts).
export function KartuProgres({ g }: { g: GamifikasiData }) {
  // Progres dari ambang level sekarang (g.min) ke ambang level berikutnya.
  const minBerikut = g.berikut ? g.jumlahIsi + g.berikut.kurang : g.min;
  const prog = g.berikut ? (g.jumlahIsi - g.min) / Math.max(1, minBerikut - g.min) : 1;
  return (
    <SectionCard>
      <div className="flex items-center gap-4">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-bg2 text-4xl" aria-hidden>
          {g.karakter}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Caption1 className="text-fg3">Level {g.level}</Caption1>
          <Subtitle2>{g.nama}</Subtitle2>
          <Caption1 className="text-fg2">
            {g.poin} poin · {g.jumlahIsi}x bersuara
          </Caption1>
          {g.berikut ? (
            <>
              <ProgressBar value={prog} thickness="large" aria-label="Progres ke level berikutnya" />
              <Caption1 className="text-fg3">
                {g.berikut.kurang}x lagi untuk jadi {g.berikut.karakter} {g.berikut.nama}
              </Caption1>
            </>
          ) : (
            <Caption1 className="text-success">Level tertinggi! 🎉</Caption1>
          )}
        </div>
      </div>
      <Caption1 className="text-fg3">
        Poin didapat setiap kali kamu mengisi, apa pun jawabanmu. Kritik dapat poin yang sama.
      </Caption1>
    </SectionCard>
  );
}

export function PapanKelas({ papan, kelasKu, judul = "Papan partisipasi kelas minggu ini" }: { papan: BarisPapanKelas[]; kelasKu?: string; judul?: string }) {
  if (papan.length === 0) return null;
  return (
    <SectionCard title={judul} icon={<TrophyRegular />} description="Persentase siswa tiap kelas yang sudah bersuara. Jawabannya tetap rahasia.">
      <ol className="flex flex-col gap-1.5">
        {papan.map((b, i) => (
          <li
            key={b.kelas}
            className={
              "flex items-center gap-3 rounded-fluent-m px-3 py-2 " + (b.kelas === kelasKu ? "bg-brand-bg2" : "bg-bg2")
            }
          >
            <Text weight="semibold" className="w-6 text-center tabular-nums">
              {i === 0 && b.persen > 0 ? "🥇" : i === 1 && b.persen > 0 ? "🥈" : i === 2 && b.persen > 0 ? "🥉" : i + 1}
            </Text>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <Text weight={b.kelas === kelasKu ? "semibold" : "regular"}>
                  {b.kelas}
                  {b.kelas === kelasKu ? " (kelasmu)" : ""}
                </Text>
                <Caption1 className="tabular-nums text-fg2">
                  {b.persen}% · {b.peserta}/{b.total}
                </Caption1>
              </div>
              <ProgressBar value={b.persen / 100} thickness="medium" aria-label={`Partisipasi ${b.kelas}`} />
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

export function RingkasanAgregat({ r, periode }: { r: RingkasanSuaraAnak; periode: string }) {
  if (!r.cukup) {
    return (
      <Caption1 className="text-fg3">
        Ringkasan muncul setelah ada minimal {AGREGAT_MIN} jawaban ({periode}), supaya jawaban perorangan tidak bisa ditebak.
        Saat ini: {r.total} jawaban.
      </Caption1>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <Caption1 className="text-fg3">
        {r.total} jawaban · {periode} · {r.persenDiisiSendiri}% diisi sendiri oleh siswa
      </Caption1>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["😊 Suka", r.penilaian.suka],
          ["🍽️ Habis", r.habis.habis],
          ["🙁 Kemasan kurang bersih", r.kemasanKurangBersih],
        ].map(([l, v]) => (
          <div key={l as string} className="flex flex-col rounded-fluent-m bg-bg2 p-2">
            <Caption1 className="text-fg3">{l}</Caption1>
            <Text weight="semibold" className="tabular-nums">
              {v as number}%
            </Text>
          </div>
        ))}
      </div>
      {[
        ["Paling disukai", r.topDisukai],
        ["Paling kurang disukai", r.topKurangDisukai],
        ["Paling ingin diperbaiki", r.topPerbaikan],
      ].map(([judul, list]) =>
        (list as { value: string; label: string; jumlah: number }[]).length ? (
          <div key={judul as string} className="flex flex-wrap items-center gap-1.5">
            <Caption1 className="text-fg2">{judul as string}:</Caption1>
            {(list as { value: string; label: string; jumlah: number }[]).map((t) => (
              <Badge key={t.value} appearance="tint" shape="rounded" color="informative">
                {t.label} · {t.jumlah}
              </Badge>
            ))}
          </div>
        ) : null
      )}
    </div>
  );
}

export type PengumumanAnak = { id: string; judul: string; isi: string; diputuskanAt: string | null };

// "Kata kalian & tindak lanjutnya" (anak: "berharap masukan tidak diabaikan").
export function KataKalian({ ringkasan, pengumuman }: { ringkasan: RingkasanSuaraAnak; pengumuman: PengumumanAnak[] }) {
  return (
    <SectionCard title="Kata kalian & tindak lanjutnya" icon={<MegaphoneRegular />}>
      <RingkasanAgregat r={ringkasan} periode="14 hari terakhir di sekolahmu" />
      <div className="flex flex-col gap-2">
        <Caption1 className="inline-flex items-center gap-1 font-semibold text-fg2">
          <PeopleTeamRegular /> Yang sudah dilakukan pengelola makanan
        </Caption1>
        {pengumuman.length === 0 ? (
          <Caption1 className="text-fg3">Belum ada pengumuman tindak lanjut.</Caption1>
        ) : (
          <ul className="flex flex-col gap-2">
            {pengumuman.map((p) => (
              <li key={p.id} className="rounded-fluent-m border-l-4 border-brand-stroke bg-bg2 px-3 py-2">
                <Text weight="semibold" className="block!">
                  {p.judul}
                </Text>
                <Body1 className="block!">{p.isi}</Body1>
                {p.diputuskanAt && <Caption1 className="text-fg3">{formatTanggalPendek(p.diputuskanAt)}</Caption1>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </SectionCard>
  );
}
