"use client";

// Demo oturumu: seçili rol ve kampüs tarayıcıda hatırlanır.
// Firebase Auth gelince rol, kurum üyelik belgesinden okunacak; ekranlar değişmeyecek.

import { useCallback, useEffect, useState } from "react";
import type { Role } from "@/core/types";

function useStored<T extends string>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(key) as T | null;
      if (v) setValue(v);
    } catch {
      /* depolama kapalı */
    }
  }, [key]);
  const set = useCallback(
    (v: T) => {
      setValue(v);
      try {
        window.localStorage.setItem(key, v);
      } catch {
        /* depolama kapalı */
      }
    },
    [key],
  );
  return [value, set] as const;
}

export const useRole = () => useStored<Role>("ra.role", "site_admin");
export const useSelectedSite = () => useStored<string>("ra.site", "kadikoy");

/** Demo kullanıcısının adı (kim kapattı, kim cevapladı). */
export const DEMO_USER: Record<Role, string> = {
  platform_admin: "Risk Avcısı",
  org_admin: "Genel Müdür",
  site_admin: "Kampüs Müdürü",
  assessor: "Salih S. (değerlendirici)",
  staff: "Öğretmen",
  guardian: "Veli",
};
