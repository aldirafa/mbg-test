"use client";

import { Badge, Body1, Caption1, ProgressBar, Text } from "@fluentui/react-components";
import { BuildingRegular, PersonProhibitedRegular } from "@fluentui/react-icons";
import { SectionCard } from "@/components/ui/section-card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatTanggalPendek } from "@/lib/format";

export type ProfilSekolahData = {
  profil: {
    namaSekolah: string;
    alamat: string;
    namaSppg: string;
    jenjang: string;
    jenjangTerdaftar: string[];
    jadwalTerimaPagi: string | null;
    jadwalTerimaSiang: string | null;
    zonaWaktu: string;
    provinsi: string | null;
    kabupatenKota: string | null;
    jumlahSiswa: number | null;
  };
  kepalaSekolah?: { nama: string | null; email: string | null; noWa: string | null };
  kelengkapan: {
    distribusiMenunggu: number;
    refleksiMingguIni: boolean;
    jadwalDiatur: boolean;
    lokasiDiatur: boolean;
    kebutuhanKhususDiisi: boolean;
  };
  persetujuan: {
    totalSiswaTerdaftar: number;
    sudahMengisi: number;
    tidakIkut: { siswaId: string; nama: string; kelas: string | null; sejak: string; alasan: string | null }[];
  };
};

// Informasi dasar sekolah = data REGISTRASI yg diatur Dinas (UT Des 2026, pakar: data
// statis dipisah & dikunci, jenjang gak dipilih sekolah biar gak salah klik).
export function RegistrasiSekolahCard({ data }: { data: ProfilSekolahData }) {
  const p = data.profil;
  const baris: [string, string][] = [
    ["Jenjang terdaftar", p.jenjangTerdaftar.join(", ")],
    ["SPPG", p.namaSppg],
    ["Jadwal tiba makan pagi", p.jadwalTerimaPagi ? `${p.jadwalTerimaPagi} ${p.zonaWaktu}` : "Belum diatur"],
    ["Jadwal tiba makan siang", p.jadwalTerimaSiang ? `${p.jadwalTerimaSiang} ${p.zonaWaktu}` : "Belum diatur"],
    ["Wilayah", [p.kabupatenKota, p.provinsi].filter(Boolean).join(", ") || "-"],
    ["Alamat", p.alamat],
  ];
  return (
    <SectionCard
      title="Data Registrasi Sekolah"
      description="Diatur oleh Dinas. Hubungi Dinas jika ada yang tidak sesuai."
      icon={<BuildingRegular />}
    >
      <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-fluent-m bg-bg2 p-3 sm:grid-cols-[auto_1fr]">
        {baris.map(([k, v]) => (
          <div key={k} className="contents">
            <dt>
              <Caption1 className="text-fg3">{k}</Caption1>
            </dt>
            <dd>
              <Body1 className={v === "Belum diatur" ? "text-warning" : ""}>{v}</Body1>
            </dd>
          </div>
        ))}
      </dl>
      {!data.kelengkapan.jadwalDiatur && (
        <Caption1 className="text-fg3">
          Tanpa jadwal tiba, keterlambatan dihitung dari jam kirim SPPG. Minta Dinas mengatur jadwal agar penilaiannya sesuai
          jadwal sekolah.
        </Caption1>
      )}
    </SectionCard>
  );
}

// Anak yg orang tuanya memilih TIDAK ikut program -- nama + kelas buat sekolah (keputusan
// user), supaya pembagian di kelas & jumlah porsi bisa menyesuaikan.
export function AnakTidakIkutCard({ data }: { data: ProfilSekolahData }) {
  const { totalSiswaTerdaftar, sudahMengisi, tidakIkut } = data.persetujuan;
  return (
    <SectionCard
      title="Persetujuan Orang Tua"
      description="Siswa yang terdaftar di sistem beserta keputusan orang tuanya."
      icon={<PersonProhibitedRegular />}
      action={
        <Badge appearance="tint" color={tidakIkut.length ? "warning" : "success"} shape="rounded">
          {tidakIkut.length} tidak ikut
        </Badge>
      }
    >
      <div className="flex flex-col gap-1">
        <Caption1 className="text-fg2">
          {sudahMengisi} dari {totalSiswaTerdaftar} siswa terdaftar sudah diisi persetujuannya oleh orang tua
        </Caption1>
        <ProgressBar value={totalSiswaTerdaftar ? sudahMengisi / totalSiswaTerdaftar : 0} thickness="large" />
      </div>
      {tidakIkut.length === 0 ? (
        <EmptyState icon={<PersonProhibitedRegular />} title="Belum ada siswa yang tidak ikut program" />
      ) : (
        <ul className="flex flex-col divide-y divide-stroke2">
          {tidakIkut.map((a) => (
            <li key={a.siswaId} className="flex flex-col py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text weight="semibold">
                  {a.nama}
                  {a.kelas ? ` · ${a.kelas}` : ""}
                </Text>
                <Caption1 className="text-fg3">sejak {formatTanggalPendek(a.sejak)}</Caption1>
              </div>
              {a.alasan && <Caption1 className="text-fg2">Alasan: {a.alasan}</Caption1>}
            </li>
          ))}
        </ul>
      )}
      <Caption1 className="text-fg3">Hanya sekolah yang melihat nama. SPPG cuma melihat jumlahnya.</Caption1>
    </SectionCard>
  );
}
