"use client";

import { useEffect, useState } from "react";
import {
  Badge,
  Body1,
  Button,
  Caption1,
  Field,
  Input,
  Skeleton,
  SkeletonItem,
  Spinner,
  Textarea,
} from "@fluentui/react-components";
import {
  ArrowRightRegular,
  ChatWarningRegular,
  CheckmarkRegular,
  EditRegular,
  PersonRegular,
  SaveRegular,
} from "@fluentui/react-icons";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppToast } from "@/components/ui/toast";
import { StatusChip } from "@/components/ui/status-chip";
import { STATUS_PENGADUAN_TERTUTUP, TRANSISI_PENGADUAN } from "@/lib/status";
import { formatTanggalPendek } from "@/lib/format";
import { Select } from "@/components/ui/select";
import { LABEL_KEPARAHAN, tahapInsiden } from "@/lib/insiden";
import {
  LABEL_PENANGGUNG_JAWAB,
  formatNomorTiket,
  labelJenis,
  labelKategori,
  type JenisPengaduan,
  type PenanggungJawab,
} from "@/lib/pengaduan";

type PengaduanItem = {
  // UT Des 2026 (Tema C): laporan langsung dari anak via halaman Suara Anak.
  dariSiswa?: boolean;
  id: string;
  nomor: number;
  isi: string;
  status: string;
  createdAt: string;
  jenis: JenisPengaduan | null;
  kategori: string | null;
  penanggungJawab: PenanggungJawab | null;
  tanggapan: string | null;
  // Tema E (insiden)
  jumlahTerdampak?: number | null;
  tingkatKeparahan?: "ringan" | "sedang" | "berat" | null;
  terkonfirmasiAt?: string | null;
  sekolah?: { namaSekolah: string } | null;
  orangtua?: { nama: string } | null;
  sppg?: { namaSppg: string } | null;
  siswa?: { nama: string; kelas: string | null; sekolah: { namaSekolah: string } } | null;
};

// Label tombol per status TUJUAN (alur transisi di src/lib/status.ts).
const LABEL_AKSI: Record<string, string> = {
  diverifikasi: "Verifikasi",
  ditindaklanjuti: "Tandai Ditindaklanjuti",
  selesai: "Tandai Selesai",
  tidak_terbukti: "Tutup: Tidak terbukti",
};

function SatuPengaduan({ p, onBerubah }: { p: PengaduanItem; onBerubah: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [tanggapan, setTanggapan] = useState(p.tanggapan ?? "");
  const toast = useAppToast();
  const aksi = TRANSISI_PENGADUAN[p.status] ?? [];
  const insiden = p.jenis === "insiden";
  // Tema E: insiden "Laporan awal" -> "Terkonfirmasi" saat diverifikasi; keparahan wajib.
  const perluKonfirmasi = insiden && !p.terkonfirmasiAt;
  const [keparahan, setKeparahan] = useState<"ringan" | "sedang" | "berat" | null>(p.tingkatKeparahan ?? null);
  const [terdampak, setTerdampak] = useState(p.jumlahTerdampak != null ? String(p.jumlahTerdampak) : "");

  async function patch(body: {
    status?: string;
    tanggapan?: string;
    tingkatKeparahan?: string;
    jumlahTerdampak?: number | null;
  }) {
    setBusy(true);
    const res = await fetch(`/api/dinas/pengaduan/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast(body.tingkatKeparahan && perluKonfirmasi ? "Insiden dikonfirmasi" : "Pengaduan diperbarui", {
        body: body.tingkatKeparahan && perluKonfirmasi ? "Alert kedua dikirim ke instansi terkait." : "Pelapor mendapat notifikasi.",
      });
      setEdit(false);
      await onBerubah();
    } else {
      const d = await res.json().catch(() => ({}));
      toast(d.error ?? "Gagal memperbarui pengaduan", { intent: "error" });
    }
    setBusy(false);
  }

  const meta = [formatNomorTiket(p.nomor), formatTanggalPendek(p.createdAt), labelJenis(p.jenis), labelKategori(p.kategori)]
    .filter(Boolean)
    .join(" · ");

  return (
    <li
      className={
        "flex flex-col gap-1.5 py-3 first:pt-0 " + (insiden && !STATUS_PENGADUAN_TERTUTUP.includes(p.status) ? "-mx-2 rounded-fluent-m bg-danger-bg px-2 first:pt-3" : "")
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Caption1 className="inline-flex flex-wrap items-center gap-1 text-fg3">
          {p.dariSiswa ? "Siswa (anonim)" : (p.sekolah?.namaSekolah ?? p.orangtua?.nama ?? "?")} <ArrowRightRegular /> {p.sppg?.namaSppg ?? "?"}
        </Caption1>
        <span className="flex gap-1">
          {insiden && (
            <Badge appearance="filled" color="danger" shape="rounded">
              Insiden
            </Badge>
          )}
          {insiden && <StatusChip jenis="insiden" status={tahapInsiden({ terkonfirmasiAt: p.terkonfirmasiAt ?? null })} />}
          {insiden && p.tingkatKeparahan && (
            <Badge appearance="tint" color="danger" shape="rounded">
              {LABEL_KEPARAHAN[p.tingkatKeparahan]}
            </Badge>
          )}
          <StatusChip jenis="pengaduan" status={p.status} />
        </span>
      </div>
      <Caption1 className="text-fg3">{meta}</Caption1>
      <Body1 className="break-words">{p.isi}</Body1>
      {p.siswa && (
        <Caption1 className="inline-flex items-center gap-1 text-fg3">
          <PersonRegular /> {p.siswa.nama}
          {p.siswa.kelas ? ` · ${p.siswa.kelas}` : ""} · {p.siswa.sekolah.namaSekolah}
        </Caption1>
      )}
      {insiden && p.jumlahTerdampak != null && (
        <Caption1 className="text-fg2">Jumlah terdampak (dilaporkan): {p.jumlahTerdampak} anak</Caption1>
      )}
      {p.penanggungJawab && (
        <Caption1 className="text-fg3">Penanggung jawab: {LABEL_PENANGGUNG_JAWAB[p.penanggungJawab]}</Caption1>
      )}

      {edit ? (
        <div className="flex flex-col gap-2">
          <Field label="Tanggapan tindak lanjut (dibaca pelapor)">
            <Textarea resize="vertical" rows={3} value={tanggapan} onChange={(_, d) => setTanggapan(d.value)} />
          </Field>
          <div className="flex gap-2">
            <Button size="small" onClick={() => setEdit(false)} disabled={busy}>
              Batal
            </Button>
            <Button
              size="small"
              appearance="primary"
              icon={busy ? <Spinner size="extra-tiny" /> : <SaveRegular />}
              disabled={busy}
              onClick={() => patch({ tanggapan })}
            >
              Simpan tanggapan
            </Button>
          </div>
        </div>
      ) : (
        p.tanggapan && (
          <div className="rounded-fluent-m border-l-4 border-brand-stroke bg-bg2 px-3 py-2">
            <Caption1 className="block! font-semibold text-fg2">Tanggapan</Caption1>
            <Body1 className="block! break-words">{p.tanggapan}</Body1>
          </div>
        )
      )}

      {!edit && perluKonfirmasi && aksi.includes("diverifikasi") && (
        <div className="grid grid-cols-1 gap-2 rounded-fluent-m bg-bg2 p-2 sm:grid-cols-2">
          <Field label="Tingkat keparahan" required>
            <Select
              aria-label="Tingkat keparahan"
              value={keparahan}
              onChange={setKeparahan}
              options={(["ringan", "sedang", "berat"] as const).map((v) => ({ value: v, label: LABEL_KEPARAHAN[v] }))}
            />
          </Field>
          <Field label="Jumlah terdampak (anak)" hint="Koreksi bila hasil verifikasi berbeda">
            <Input type="number" min={0} value={terdampak} onChange={(_, d) => setTerdampak(d.value)} />
          </Field>
          <Caption1 className="text-fg3 sm:col-span-2">
            Verifikasi mengubah status insiden menjadi Terkonfirmasi dan mengirim alert kedua ke SPPG, Puskesmas, Dinkes,
            Disdik & BGN.
          </Caption1>
        </div>
      )}

      {!edit && (
        <div className="flex flex-wrap gap-2">
          <Button size="small" icon={<EditRegular />} onClick={() => setEdit(true)} disabled={busy}>
            {p.tanggapan ? "Ubah tanggapan" : "Tulis tanggapan"}
          </Button>
          {aksi.map((tujuan) => (
            <Button
              key={tujuan}
              size="small"
              appearance={tujuan === "tidak_terbukti" ? "subtle" : "secondary"}
              disabled={
                busy ||
                (tujuan === "tidak_terbukti" && !p.tanggapan) ||
                (tujuan === "diverifikasi" && perluKonfirmasi && !keparahan)
              }
              title={
                tujuan === "tidak_terbukti" && !p.tanggapan
                  ? "Tulis tanggapan berisi alasannya dulu"
                  : tujuan === "diverifikasi" && perluKonfirmasi && !keparahan
                    ? "Pilih tingkat keparahan dulu"
                    : undefined
              }
              onClick={() =>
                patch(
                  tujuan === "diverifikasi" && perluKonfirmasi
                    ? {
                        status: tujuan,
                        tingkatKeparahan: keparahan ?? undefined,
                        jumlahTerdampak: terdampak.trim() === "" ? null : Math.max(0, Math.floor(Number(terdampak))),
                      }
                    : { status: tujuan }
                )
              }
              icon={busy ? <Spinner size="extra-tiny" /> : <CheckmarkRegular />}
            >
              {tujuan === "diverifikasi" && perluKonfirmasi ? "Konfirmasi insiden" : (LABEL_AKSI[tujuan] ?? tujuan)}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}

// Mount = panel dibuka (AccordionPanel cuma render isi saat terbuka) -> lazy-fetch.
function PengaduanContent() {
  const [list, setList] = useState<PengaduanItem[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    return fetch("/api/dinas/pengaduan")
      .then((r) => r.json())
      .then((d) => setList(d.pengaduan ?? []));
  }

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <Skeleton aria-label="Memuat pengaduan" className="flex flex-col gap-2">
        <SkeletonItem size={20} />
        <SkeletonItem size={20} />
        <SkeletonItem size={20} />
      </Skeleton>
    );
  if (list.length === 0) return <EmptyState icon={<ChatWarningRegular />} title="Belum ada pengaduan" />;

  return (
    <ul className="flex flex-col divide-y divide-stroke2">
      {list.map((p) => (
        <SatuPengaduan key={p.id} p={p} onBerubah={load} />
      ))}
    </ul>
  );
}

// Dinas/Admin kelola status semua pengaduan (Fase 2, Bagian 6.5) -- diterima ->
// ditindaklanjuti -> selesai, linear sama kayak flag triangulasi. Lazy-fetch saat dibuka.
// UT Des 2026: insiden keamanan pangan yg belum selesai diurutkan paling atas & disorot;
// Dinas bisa nulis tanggapan tindak lanjut yg dibaca pelapor (+ notifikasi ke pelapor).
export function PengaduanManager() {
  return (
    <CollapsibleCard
      title="Kelola Pengaduan"
      description="Diterima → Diverifikasi → Ditindaklanjuti → Selesai · insiden di paling atas"
      icon={<ChatWarningRegular />}
    >
      <PengaduanContent />
    </CollapsibleCard>
  );
}
