"use client";

import { useCallback, useEffect, useState } from "react";
import type { Assessment, Site, SiteEvidence } from "@/core/types";
import { getRepo } from "@/data";

export interface SiteData {
  site: Site;
  sites: Site[];
  /** Kampüste henüz tarama açılmadıysa null. */
  assessment: Assessment | null;
  evidence: SiteEvidence;
}

/** Kampüs verisi. İstenen kampüs yoksa kurumun ilk kampüsü açılır. */
export function useSiteData(orgId: string | null | undefined, siteId: string, onlyIds?: string[]) {
  const [data, setData] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!orgId) return;
    try {
      const repo = getRepo();
      const sites = await repo.listSites(orgId, onlyIds);
      const site = sites.find((s) => s.id === siteId) ?? sites[0];
      if (!site) throw new Error(onlyIds ? "Sana henüz kampüs atanmamış. Yöneticinden atama iste." : "Bu kurumda henüz kampüs yok. Kurum sayfasından ekle.");
      const ref = { orgId, siteId: site.id };
      const [assessment, evidence] = await Promise.all([repo.latestAssessment(ref), repo.getEvidence(ref)]);
      setData({ site, sites, assessment, evidence });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Veri yüklenemedi.");
    }
  }, [orgId, siteId, onlyIds?.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload, setData };
}
