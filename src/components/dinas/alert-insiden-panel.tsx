"use client";

import { useEffect, useState } from "react";
import { Badge, Body1, Button, Caption1, Text } from "@fluentui/react-components";
import { AlertUrgentRegular, ArrowRightRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { StatusChip } from "@/components/ui/status-chip";
import { Expandable } from "@/components/ui/expandable";
import { STATUS_PENGADUAN_TERTUTUP } from "@/lib/status";
import { LABEL_INSTANSI, LABEL_KEPARAHAN, LABEL_TAHAP_INSIDEN, tahapInsiden, type TahapAlert } from "@/lib/insiden";
import { formatNomorTiket, labelKategori } from "@/lib/pengaduan";

type Penerima = { nama: string; instansi: string; kanal: string[] };
type Insiden = {
  id: string;
  nomor: number;
  isi: string;
  status: string;
  kategori: string | null;
  createdAt: string;
  jumlahTerdampak: number | null;
  tingkatKeparahan: string | null;
  terkonfirmasiAt: string | null;
  sekolah: { namaSekolah: string; kabupatenKota: string | null } | null;
  sppg: { namaSppg: string } | null;
  alertInsiden: { id: string; tahap: TahapAlert; penerima: Penerima[]; createdAt: string }[];
};

const LABEL_KANAL: Record<string, string> = { "in-app": "aplikasi", email: "email", whatsapp: "WA" };

function waktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

// Panel Alert Insiden di atas Dashboard Dinas (Tema E). Hanya tampil bila ada insiden
// terbuka; konfirmasi (keparahan) dilakukan di Pengelolaan > Kelola Pengaduan.
export function AlertInsidenPanel({ onKelola }: { onKelola: () => void }) {
  const [list, setList] = useState<Insiden[] | null>(null);

  useEffect(() => {
    fetch("/api/dinas/insiden")
      .then((r) => (r.ok ? r.json() : { insiden: [] }))
      .then((d) => setList(d.insiden ?? []))
      .catch(() => setList([]));
  }, []);

  const terbuka = (list ?? []).filter((i) => !STATUS_PENGADUAN_TERTUTUP.includes(i.status));
  if (!terbuka.length) return null;
  const laporanAwal = terbuka.filter((i) => !i.terkonfirmasiAt).length;

  return (
    <SectionCard
      title="Alert Insiden Keamanan Pangan"
      description={`${terbuka.length} insiden terbuka${laporanAwal ? ` · ${laporanAwal} menunggu konfirmasi` : ""}`}
      icon={<AlertUrgentRegular />}
      action={
        <Button size="small" icon={<ArrowRightRegular />} iconPosition="after" onClick={onKelola}>
          Kelola
        </Button>
      }
      className="border-l-4 border-danger-stroke"
    >
      <ul className="flex flex-col divide-y divide-stroke2">
        {terbuka.map((i) => {
          const tahap = tahapInsiden(i);
          return (
            <li key={i.id} className="flex flex-col gap-1 py-2 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text weight="semibold">
                  {i.sekolah?.namaSekolah ?? "Sekolah tidak tercatat"}
                  {i.sekolah?.kabupatenKota ? <Caption1 className="text-fg3"> · {i.sekolah.kabupatenKota}</Caption1> : null}
                </Text>
                <span className="flex flex-wrap items-center gap-1">
                  <StatusChip jenis="insiden" status={tahap} />
                  {i.tingkatKeparahan && (
                    <Badge appearance="tint" color="danger" shape="rounded">
                      {LABEL_KEPARAHAN[i.tingkatKeparahan]}
                    </Badge>
                  )}
                </span>
              </div>
              <Caption1 className="text-fg3">
                {[
                  formatNomorTiket(i.nomor),
                  waktu(i.createdAt),
                  labelKategori(i.kategori),
                  i.jumlahTerdampak != null ? `${i.jumlahTerdampak} anak terdampak` : null,
                  i.sppg?.namaSppg,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Caption1>
              <Body1 className="line-clamp-2 break-words">{i.isi}</Body1>
              {i.alertInsiden.length > 0 && (
                <Expandable summary={`Alert terkirim (${i.alertInsiden.length})`}>
                  <ul className="flex flex-col gap-2">
                    {i.alertInsiden.map((a) => (
                      <li key={a.id}>
                        <Caption1 className="block! font-semibold text-fg2">
                          {LABEL_TAHAP_INSIDEN[a.tahap] ?? a.tahap} · {waktu(a.createdAt)}
                        </Caption1>
                        <Caption1 className="block! text-fg3">
                          {a.penerima
                            .map(
                              (p) =>
                                `${p.nama}${p.instansi !== "dinas" && LABEL_INSTANSI[p.instansi] ? ` (${LABEL_INSTANSI[p.instansi]})` : ""}: ${
                                  p.kanal.length ? p.kanal.map((k) => LABEL_KANAL[k] ?? k).join(" + ") : "belum terkirim (kanal belum aktif)"
                                }`
                            )
                            .join("; ")}
                        </Caption1>
                      </li>
                    ))}
                  </ul>
                </Expandable>
              )}
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
