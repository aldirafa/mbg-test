"use client";

import { useEffect, useState } from "react";
import {
  Avatar,
  Badge,
  Body1,
  Button,
  Caption1,
  Divider,
  MessageBar,
  MessageBarBody,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
} from "@fluentui/react-components";
import {
  DismissRegular,
  DocumentSignatureRegular,
  EditRegular,
  HeartPulseRegular,
  HistoryRegular,
  SaveRegular,
  ShieldCheckmarkRegular,
} from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { Expandable } from "@/components/ui/expandable";
import { useAppToast } from "@/components/ui/toast";
import { FormulirPersetujuan, type ChildPersetujuan } from "@/components/formulir-persetujuan-orangtua";
import { InfoPenggunaanData } from "@/components/orangtua/info-penggunaan-data";
import {
  KebutuhanKhususPicker,
  ringkasKebutuhanKhusus,
  type KebutuhanKhususDraft,
} from "@/components/orangtua/kebutuhan-khusus-picker";

function formatTanggalJam(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

function KebutuhanKhususEditor({ child, onTersimpan }: { child: ChildPersetujuan; onTersimpan: () => void }) {
  const kk = child.kebutuhanKhusus;
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState<KebutuhanKhususDraft>({
    alergi: kk?.alergi ?? [],
    disabilitas: kk?.disabilitas ?? [],
    lainnya: kk?.lainnya ?? "",
  });
  const [busy, setBusy] = useState(false);
  const toast = useAppToast();
  const ringkas = ringkasKebutuhanKhusus(kk);

  async function simpan() {
    setBusy(true);
    const res = await fetch("/api/orangtua/kebutuhan-khusus", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ siswaId: child.siswa.id, ...draft, lainnya: draft.lainnya.trim() || undefined }),
    });
    setBusy(false);
    if (res.ok) {
      toast("Data alergi & kebutuhan khusus diperbarui", { body: "Rekap di sekolah & SPPG ikut diperbarui." });
      setEdit(false);
      onTersimpan();
    } else {
      const d = await res.json().catch(() => ({}));
      toast("Gagal menyimpan", { intent: "error", body: d.error });
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <Text weight="semibold" className="inline-flex items-center gap-1.5">
          <HeartPulseRegular /> Alergi &amp; kebutuhan khusus
        </Text>
        {!edit && (
          <Button size="small" icon={<EditRegular />} onClick={() => setEdit(true)}>
            Ubah
          </Button>
        )}
      </div>
      {!edit && (
        <>
          {!kk ? (
            <MessageBar layout="multiline" intent="warning">
              <MessageBarBody>
                Belum dilengkapi. Klik <b>Ubah</b> untuk mengisi checklist alergi &amp; kebutuhan khusus.
                {child.persetujuan?.jenisAlergi && <> Catatan sebelumnya: &ldquo;{child.persetujuan.jenisAlergi}&rdquo;.</>}
              </MessageBarBody>
            </MessageBar>
          ) : ringkas.length === 0 ? (
            <Caption1 className="text-fg3">Tidak ada alergi, pantangan, atau kebutuhan khusus.</Caption1>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {ringkas.map((r) => (
                <Badge key={r} appearance="tint" color="warning" shape="rounded">
                  {r}
                </Badge>
              ))}
            </div>
          )}
          {kk && <Caption1 className="text-fg3">Terakhir diperbarui {formatTanggalJam(kk.updatedAt)}</Caption1>}
        </>
      )}
      {edit && (
        <div className="flex flex-col gap-3 rounded-fluent-m border border-stroke2 p-3">
          <KebutuhanKhususPicker value={draft} onChange={setDraft} disabled={busy} />
          <div className="flex justify-end gap-2">
            <Button icon={<DismissRegular />} onClick={() => setEdit(false)} disabled={busy}>
              Batal
            </Button>
            <Button appearance="primary" icon={busy ? <Spinner size="tiny" /> : <SaveRegular />} onClick={simpan} disabled={busy}>
              Simpan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfilSatuAnak({ child, onBerubah }: { child: ChildPersetujuan; onBerubah: () => void }) {
  const [ubahKeputusan, setUbahKeputusan] = useState(false);
  const toast = useAppToast();
  const p = child.persetujuan;

  return (
    <SectionCard
      icon={<Avatar name={child.siswa.nama} size={36} color="colorful" />}
      title={child.siswa.nama}
      description={`${child.siswa.kelas ? `${child.siswa.kelas} · ` : ""}${child.siswa.namaSekolah}`}
    >
      <div className="flex flex-col gap-1">
        <Text weight="semibold">Informasi dasar</Text>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-fluent-m bg-bg2 p-3">
          {[
            ["NIS/NISN", child.siswa.nisNisn],
            ["Kelas", child.siswa.kelas || "-"],
            ["Sekolah", child.siswa.namaSekolah],
            ["Orang tua/wali", child.orangtua.nama],
            ["No. HP kontak", p?.noHpOrangTua ?? child.orangtua.noWa ?? "-"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <Caption1 className="text-fg3">{k}</Caption1>
              </dt>
              <dd>
                <Body1>{v}</Body1>
              </dd>
            </div>
          ))}
        </dl>
        <Caption1 className="text-fg3">
          Identitas dikelola sekolah. Jika ada yang salah, kirim pengaduan kategori &ldquo;Data anak tidak sesuai&rdquo;.
        </Caption1>
      </div>

      <Divider />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Text weight="semibold" className="inline-flex items-center gap-1.5">
            <DocumentSignatureRegular /> Persetujuan program
          </Text>
          {p && !ubahKeputusan && (
            <Button size="small" icon={<EditRegular />} onClick={() => setUbahKeputusan(true)}>
              Ubah keputusan
            </Button>
          )}
        </div>
        {p && !ubahKeputusan && (
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge appearance="filled" shape="rounded" color={p.bersedia ? "success" : "danger"}>
                {p.bersedia ? "Bersedia ikut program" : "Tidak bersedia"}
              </Badge>
              <Caption1 className="text-fg3">
                sejak {formatTanggalJam(p.updatedAt ?? p.createdAt)} · ditandatangani {p.namaTandaTangan}
              </Caption1>
            </div>
            {!p.bersedia && p.alasanTidakBersedia && <Caption1 className="text-fg2">Alasan: {p.alasanTidakBersedia}</Caption1>}
          </div>
        )}
        {ubahKeputusan && (
          <div className="rounded-fluent-m border border-stroke2 p-3">
            <FormulirPersetujuan
              child={child}
              mode="ubah"
              onBatal={() => setUbahKeputusan(false)}
              onSelesai={() => {
                toast("Keputusan baru tersimpan", { body: "Perubahan tercatat di riwayat persetujuan." });
                setUbahKeputusan(false);
                onBerubah();
              }}
            />
          </div>
        )}
        {child.riwayat.length > 0 && (
          <Expandable
            summary={
              <span className="inline-flex items-center gap-1.5">
                <HistoryRegular /> Riwayat persetujuan ({child.riwayat.length})
              </span>
            }
          >
            <ol className="flex flex-col gap-1.5">
              {child.riwayat.map((r) => (
                <li key={r.id} className="flex flex-col rounded-fluent-m border border-stroke2 px-3 py-2">
                  <Text weight="semibold">{r.bersedia ? "Bersedia" : "Tidak bersedia"}</Text>
                  <Caption1 className="text-fg3">
                    {formatTanggalJam(r.createdAt)} · oleh {r.namaTandaTangan}
                  </Caption1>
                  {!r.bersedia && r.alasanTidakBersedia && <Caption1 className="text-fg2">Alasan: {r.alasanTidakBersedia}</Caption1>}
                </li>
              ))}
            </ol>
          </Expandable>
        )}
      </div>

      <Divider />

      <KebutuhanKhususEditor key={child.kebutuhanKhusus?.updatedAt ?? "baru"} child={child} onTersimpan={onBerubah} />
    </SectionCard>
  );
}

// Tab "Profil Anak" (UT Des 2026, pakar: pisahkan informasi dasar/statis dari aktivitas
// harian; persetujuan bisa diubah dgn jejak; alergi cuma diperbarui kalau ada perubahan).
export function ProfilAnak() {
  const [children, setChildren] = useState<ChildPersetujuan[] | null>(null);

  function load() {
    return fetch("/api/orangtua/persetujuan")
      .then((r) => r.json())
      .then((d) => setChildren(d.children ?? []));
  }

  useEffect(() => {
    load();
  }, []);

  if (!children) {
    return (
      <SectionCard>
        <Skeleton aria-label="Memuat profil anak" className="flex flex-col gap-2">
          <SkeletonItem size={40} />
          <SkeletonItem size={64} />
        </Skeleton>
      </SectionCard>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {children.map((c) => (
          <ProfilSatuAnak key={c.siswa.id} child={c} onBerubah={load} />
        ))}
      </div>
      <SectionCard title="Penggunaan data anak" icon={<ShieldCheckmarkRegular />}>
        <InfoPenggunaanData />
      </SectionCard>
    </div>
  );
}
