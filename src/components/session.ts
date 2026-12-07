"use client";

// Demo oturumu: seçili rol ve kampüs tarayıcıda hatırlanır.
// Firebase Auth gelince rol, kurum üyelik belgesinden okunacak; ekranlar değişmeyecek.

import { useCallback, useEffect, useState } from "react";
import type { Role, SegmentId } from "@/core/types";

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
/** Tanıtımda seçilen kurum türü. */
export const useDemoSegment = () => useStored<SegmentId>("ra.demo.seg", "okul");
export const useSelectedSite = () => useStored<string>("ra.site", "kadikoy");

/** Tanıtımda her kurum türünde seçilebilen roller. */
export const DEMO_ROLES_FOR: Record<SegmentId, Role[]> = {
  okul: ["org_admin", "site_admin", "assessor", "staff", "guardian"],
  kurum: ["org_admin", "site_admin", "assessor", "staff", "guardian"],
  kobi: ["org_admin", "site_admin", "staff"],
  ev: ["org_admin", "staff", "guardian"],
};

/** Demo kullanıcısının adı (kim kapattı, kim cevapladı). */
export const DEMO_USER: Record<Role, string> = {
  platform_admin: "Risk Avcısı",
  org_admin: "Genel Müdür",
  site_admin: "Kampüs Müdürü",
  assessor: "Salih S. (değerlendirici)",
  staff: "Öğretmen",
  guardian: "Veli",
};
