"use client";

import { useEffect, useRef, useState } from "react";

function baca<T>(key: string, awal: () => T): { nilai: T; ada: boolean } {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return { nilai: { ...awal(), ...(JSON.parse(raw) as T) }, ada: true };
  } catch {}
  return { nilai: awal(), ada: false };
}

// Draf form tersimpan otomatis di perangkat (localStorage) -- UT Des 2026, pakar: "pengguna
// dapat menyimpan sebagian pekerjaan dan melanjutkan bagian lain tanpa harus menyelesaikan
// semua sekaligus". Cuma kenyamanan per perangkat: bisa hilang (mode privat, data browser
// dihapus), jadi data resmi tetap baru tersimpan setelah dikirim ke server.
// `key` boleh null dulu (mis. nunggu data dimuat) -- draf dibaca ulang tiap key berubah.
export function useDraft<T>(key: string | null, awal: () => T) {
  const [state, setState] = useState<{ key: string | null; nilai: T; ada: boolean }>(() =>
    key && typeof window !== "undefined" ? { key, ...baca(key, awal) } : { key, nilai: awal(), ada: false }
  );

  // Key berubah -> muat draf utk key baru (tanpa langsung menulis balik).
  if (state.key !== key) {
    const next = key && typeof window !== "undefined" ? baca(key, awal) : { nilai: awal(), ada: false };
    setState({ key, ...next });
  }

  const dirty = useRef(false);
  useEffect(() => {
    if (!state.key || !dirty.current) return;
    dirty.current = false;
    try {
      window.localStorage.setItem(state.key, JSON.stringify(state.nilai));
    } catch {}
  }, [state]);

  function setNilai(next: T | ((prev: T) => T)) {
    dirty.current = true;
    setState((s) => ({
      ...s,
      nilai: typeof next === "function" ? (next as (prev: T) => T)(s.nilai) : next,
      ada: s.key != null,
    }));
  }

  function hapusDraf() {
    if (state.key) {
      try {
        window.localStorage.removeItem(state.key);
      } catch {}
    }
    setState((s) => ({ ...s, ada: false }));
  }

  return [state.nilai, setNilai, { adaDraf: state.ada, hapusDraf }] as const;
}
