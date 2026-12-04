"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Avatar,
  Badge,
  Body1,
  Button,
  Caption1,
  Divider,
  Field,
  MessageBar,
  MessageBarBody,
  Skeleton,
  SkeletonItem,
  Spinner,
  Subtitle2,
  Tab,
  TabList,
  Textarea,
} from "@fluentui/react-components";
import {
  CalendarLtrRegular,
  ChatWarningRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  DismissRegular,
  EmojiRegular,
  FoodRegular,
  HomeRegular,
  PeopleCommunityRegular,
  PersonRegular,
  SendRegular,
  StarRegular,
  WarningRegular,
} from "@fluentui/react-icons";
import { DashboardShell } from "@/components/dashboard-shell";
import { RatingWidget } from "@/components/rating-widget";
import { PengaduanPanel } from "@/components/pengaduan-panel";
import { PersetujuanOrangtuaGate } from "@/components/formulir-persetujuan-orangtua";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Expandable } from "@/components/ui/expandable";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAppToast } from "@/components/ui/toast";
import { MenuDetail, labelWaktuMakan, namaKomponenMenu, type MenuOrtu } from "@/components/orangtua/menu-detail";
import { MenuKalender } from "@/components/orangtua/menu-kalender";
import { ProfilAnak } from "@/components/orangtua/profil-anak";
import { FeedbackAnakRingkas, type FeedbackAnakData } from "@/components/orangtua/feedback-anak-ringkas";
import { IsiSuaraAnakPendamping } from "@/components/suara-anak/isi-pendamping";
import type { JenjangBgn } from "@/lib/bgn";
import type { TrackingDistribusi } from "@/lib/tracking";
import { InfoPerubahanMenuView, TrackingDistribusiView } from "@/components/tracking-distribusi";

type ChildData = {
  siswa: { id: string; nama: string; kelas: string | null };
  suaraAnak: { mode: "harian" | "mingguan"; adaYangDinilai: boolean; sudahMengisi: boolean };
  sekolah: { namaSekolah: string; jenjang: JenjangBgn };
  bersedia: boolean | null;
  distribusi: {
    id: string;
    status: string;
    waktuKirim: string | null;
    waktuTerima: string | null;
    hariIni: boolean;
    tracking?: TrackingDistribusi;
    menu: MenuOrtu & { sppg: { id: string; namaSppg: string } };
  } | null;
  konfirmasi: { statusTerima: string; catatan: string | null } | null;
};

type FeedbackResponse = { rentangHari: number; agregatMin: number; children: FeedbackAnakData[] };

type TabValue = "beranda" | "menu" | "pengaduan" | "profil";

function jamWib(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
}

function tanggalWib(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
}

// Portal orang tua -- UT Des 2026: dipecah jadi tab biar beranda tetap ringkas (ringkasan
// anak, menu hari ini, akses cepat pengaduan) & data dasar/statis terpisah dari aktivitas
// harian (pakar). Beranda = 1 halaman ringkas sesuai permintaan orang tua.
export function OrangtuaDashboard() {
  const [tab, setTab] = useState<TabValue>("beranda");
  const [children, setChildren] = useState<ChildData[]>([]);
  const [feedback, setFeedback] = useState<FeedbackResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [masalahOpenFor, setMasalahOpenFor] = useState<string | null>(null);
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [pengaduanUntuk, setPengaduanUntuk] = useState<string | undefined>(undefined);
  const [isiSuaraUntuk, setIsiSuaraUntuk] = useState<string | null>(null);
  const toast = useAppToast();

  const load = useCallback(() => {
    return fetch("/api/orangtua/menu-hari-ini")
      .then((r) => r.json())
      .then((d) => setChildren(d.children ?? []));
  }, []);

  const loadFeedback = useCallback(() => {
    return fetch("/api/orangtua/feedback-anak")
      .then((r) => r.json())
      .then((d) => setFeedback(d));
  }, []);

  useEffect(() => {
    Promise.all([load(), loadFeedback()]).finally(() => setLoading(false));
  }, [load, loadFeedback]);

  async function submitKonfirmasi(child: ChildData, statusTerima: "diterima" | "ada_masalah", note?: string) {
    if (!child.distribusi) return;
    setBusy(true);
    const res = await fetch("/api/orangtua/konfirmasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        distribusiId: child.distribusi.id,
        siswaId: child.siswa.id,
        statusTerima,
        catatan: note,
      }),
    });
    await load();
    if (res.ok) {
      toast(statusTerima === "diterima" ? "Terima kasih, konfirmasi tercatat" : "Laporan terkirim", {
        intent: statusTerima === "diterima" ? "success" : "warning",
      });
    } else {
      const d = await res.json().catch(() => ({}));
      toast("Gagal menyimpan konfirmasi", { intent: "error", body: d.error });
    }
    setBusy(false);
    setMasalahOpenFor(null);
    setCatatan("");
  }

  function laporkan(siswaId: string) {
    setPengaduanUntuk(siswaId);
    setTab("pengaduan");
  }

  const anakOpsi = children.map((c) => ({ id: c.siswa.id, nama: c.siswa.nama }));

  return (
    <PersetujuanOrangtuaGate>
      <DashboardShell title="Portal Orang Tua" subtitle="Menu hari ini, konfirmasi, dan pengaduan untuk anak Anda">
        <div className="overflow-x-auto rounded-fluent-l bg-bg1 px-1 shadow-sm mbg-rise">
          <TabList
            selectedValue={tab}
            onTabSelect={(_, d) => {
              setTab(d.value as TabValue);
              // Data beranda bisa berubah dari tab lain (mis. ubah keputusan di Profil Anak).
              if (d.value === "beranda") {
                load();
                loadFeedback();
              }
            }}
            size="large"
          >
            <Tab value="beranda" icon={<HomeRegular />}>
              Beranda
            </Tab>
            <Tab value="menu" icon={<CalendarLtrRegular />}>
              Menu
            </Tab>
            <Tab value="pengaduan" icon={<ChatWarningRegular />}>
              Pengaduan
            </Tab>
            <Tab value="profil" icon={<PersonRegular />}>
              Profil Anak
            </Tab>
          </TabList>
        </div>

        {tab === "beranda" && (
          <>
            {loading && (
              <Skeleton aria-label="Memuat data anak" className="grid gap-4 lg:grid-cols-2">
                <SkeletonItem size={128} shape="rectangle" />
                <SkeletonItem size={128} shape="rectangle" />
              </Skeleton>
            )}
            {!loading && children.length === 0 && (
              <SectionCard>
                <EmptyState icon={<PeopleCommunityRegular />} title="Belum ada data anak terhubung ke akun ini" />
              </SectionCard>
            )}

            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {children.map((child) => {
                const d = child.distribusi;
                const menu = d?.menu;
                const ikut = child.bersedia !== false;
                const menungguSekolah = d?.status === "dikirim";
                const komponen = menu ? namaKomponenMenu(menu) : [];
                const fb = feedback?.children.find((f) => f.siswa.id === child.siswa.id);

                return (
                  <SectionCard
                    key={child.siswa.id}
                    icon={<Avatar name={child.siswa.nama} size={36} color="colorful" />}
                    title={child.siswa.nama}
                    description={`${child.siswa.kelas ? `${child.siswa.kelas} · ` : ""}${child.sekolah.namaSekolah}`}
                    action={
                      <Button size="small" icon={<ChatWarningRegular />} onClick={() => laporkan(child.siswa.id)}>
                        Laporkan masalah
                      </Button>
                    }
                  >
                    {!ikut && (
                      <MessageBar layout="multiline" intent="warning">
                        <MessageBarBody>
                          {child.siswa.nama} tercatat <b>tidak ikut program</b>. Menu tetap ditampilkan sebagai informasi.
                          Keputusan bisa diubah di tab Profil Anak.
                        </MessageBarBody>
                      </MessageBar>
                    )}

                    <div className="flex flex-col gap-1 rounded-fluent-l bg-brand-bg2 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Caption1 className="inline-flex items-center gap-1 font-semibold text-brand">
                          <FoodRegular /> {d?.hariIni ? "Menu hari ini" : d ? "Menu terakhir" : "Menu hari ini"}
                        </Caption1>
                        {d && <StatusBadge status={d.status} />}
                      </div>
                      {d && menu ? (
                        <>
                          {d.waktuKirim && (
                            <Caption1 className="text-fg2">
                              {tanggalWib(d.waktuKirim)}
                              {labelWaktuMakan(menu.untukWaktu) ? ` · ${labelWaktuMakan(menu.untukWaktu)}` : ""}
                              {` · dikirim ${jamWib(d.waktuKirim)}`}
                              {d.waktuTerima ? ` · diterima sekolah ${jamWib(d.waktuTerima)}` : ""}
                            </Caption1>
                          )}
                          <Subtitle2>{komponen.join(", ") || "Menu"}</Subtitle2>
                          {!d.hariIni && (
                            <Caption1 className="text-fg3">Belum ada menu untuk hari ini, ini menu terakhir yang dikirim.</Caption1>
                          )}
                        </>
                      ) : (
                        <Body1 className="text-fg3">Belum ada menu yang tercatat.</Body1>
                      )}
                    </div>

                    {d?.tracking?.perubahanMenu && <InfoPerubahanMenuView info={d.tracking.perubahanMenu} />}

                    {d && menu && (
                      <Expandable summary="Lihat foto & informasi gizi">
                        <MenuDetail menu={menu} jenjang={child.sekolah.jenjang} />
                      </Expandable>
                    )}

                    {d?.tracking && (
                      <Expandable summary="Lacak pengiriman makanan" defaultOpen={d.hariIni && d.status === "dikirim"}>
                        <TrackingDistribusiView tracking={{ ...d.tracking, perubahanMenu: null }} />
                      </Expandable>
                    )}

                    {ikut && d && menungguSekolah && (
                      <MessageBar layout="multiline" intent="info" icon={<ClockRegular />}>
                        <MessageBarBody>Menunggu konfirmasi sekolah, belum bisa dikonfirmasi dulu.</MessageBarBody>
                      </MessageBar>
                    )}

                    {ikut && d && !menungguSekolah && !child.konfirmasi && masalahOpenFor !== child.siswa.id && (
                      <div className="flex flex-col gap-2">
                        <Subtitle2>Apakah {child.siswa.nama} menerima makanan ini?</Subtitle2>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <Button
                            appearance="primary"
                            size="large"
                            disabled={busy}
                            icon={busy ? <Spinner size="tiny" /> : <CheckmarkCircleRegular />}
                            onClick={() => submitKonfirmasi(child, "diterima")}
                          >
                            Ya, diterima
                          </Button>
                          <Button
                            size="large"
                            disabled={busy}
                            icon={<WarningRegular />}
                            onClick={() => setMasalahOpenFor(child.siswa.id)}
                          >
                            Tidak / ada masalah
                          </Button>
                        </div>
                      </div>
                    )}

                    {masalahOpenFor === child.siswa.id && (
                      <div className="flex flex-col gap-2 mbg-rise">
                        <Field
                          label="Ceritain apa yang terjadi"
                          hint="Untuk masalah serius (makanan basi, benda asing, anak sakit), gunakan tombol Laporkan masalah."
                        >
                          <Textarea
                            resize="vertical"
                            rows={3}
                            value={catatan}
                            onChange={(_, v) => setCatatan(v.value)}
                            placeholder={`Contoh: ${child.siswa.nama} bilang gak kebagian nasi hari ini...`}
                          />
                        </Field>
                        <div className="flex justify-end gap-2">
                          <Button icon={<DismissRegular />} onClick={() => setMasalahOpenFor(null)}>
                            Batal
                          </Button>
                          <Button
                            appearance="primary"
                            disabled={busy}
                            icon={busy ? <Spinner size="tiny" /> : <SendRegular />}
                            onClick={() => submitKonfirmasi(child, "ada_masalah", catatan)}
                          >
                            Kirim Laporan
                          </Button>
                        </div>
                      </div>
                    )}

                    {child.konfirmasi &&
                      (child.konfirmasi.statusTerima === "diterima" ? (
                        <MessageBar layout="multiline" intent="success">
                          <MessageBarBody>
                            Terima kasih sudah konfirmasi. {child.siswa.nama} tercatat menerima makanan ini.
                          </MessageBarBody>
                        </MessageBar>
                      ) : (
                        <MessageBar layout="multiline" intent="warning">
                          <MessageBarBody>Laporan terkirim. Status: menunggu ditindaklanjuti.</MessageBarBody>
                        </MessageBar>
                      ))}

                    {fb && feedback && (
                      <>
                        <Divider />
                        <div className="flex flex-col gap-1">
                          <Caption1 className="inline-flex items-center gap-1 font-semibold text-fg2">
                            <EmojiRegular /> Suara Anak
                            {fb.jawaban.length > 0 && (
                              <Badge appearance="tint" shape="rounded" size="small" color="brand">
                                {fb.jawaban.length}
                              </Badge>
                            )}
                          </Caption1>
                          <FeedbackAnakRingkas
                            data={fb}
                            rentangHari={feedback.rentangHari}
                            agregatMin={feedback.agregatMin}
                            onBerubah={loadFeedback}
                          />
                          {isiSuaraUntuk === child.siswa.id ? (
                            <IsiSuaraAnakPendamping
                              endpoint="/api/orangtua/suara-anak"
                              siswaId={child.siswa.id}
                              namaAnak={child.siswa.nama}
                              mode={child.suaraAnak.mode}
                              keterangan="Jawaban ditandai “dibantu orang tua” dan dihitung terpisah dari jawaban yang diisi anak sendiri."
                              onBatal={() => setIsiSuaraUntuk(null)}
                              onSelesai={() => {
                                setIsiSuaraUntuk(null);
                                load();
                                loadFeedback();
                              }}
                            />
                          ) : (
                            child.suaraAnak.adaYangDinilai &&
                            !child.suaraAnak.sudahMengisi && (
                              <div>
                                <Button size="small" icon={<EmojiRegular />} onClick={() => setIsiSuaraUntuk(child.siswa.id)}>
                                  Isi Suara Anak bersama {child.siswa.nama}
                                </Button>
                              </div>
                            )
                          )}
                        </div>
                      </>
                    )}

                    {ikut && d && !menungguSekolah && (
                      <>
                        <Divider />
                        <div className="flex flex-col gap-2">
                          <Caption1 className="inline-flex items-center gap-1 font-semibold text-fg2">
                            <StarRegular /> Rating
                          </Caption1>
                          <RatingWidget
                            endpoint="/api/orangtua/rating"
                            extraBody={{ sppgId: d.menu.sppg.id }}
                            label={`Kasih rating buat ${d.menu.sppg.namaSppg}`}
                          />
                        </div>
                      </>
                    )}
                  </SectionCard>
                );
              })}
            </div>
          </>
        )}

        {tab === "menu" && <MenuKalender />}

        {tab === "pengaduan" && (
          <PengaduanPanel
            key={pengaduanUntuk ?? "semua"}
            endpoint="/api/orangtua/pengaduan"
            title="Pengaduan & Masukan"
            berkategori
            anakOpsi={anakOpsi}
            siswaIdAwal={pengaduanUntuk}
          />
        )}

        {tab === "profil" && <ProfilAnak />}
      </DashboardShell>
    </PersetujuanOrangtuaGate>
  );
}
