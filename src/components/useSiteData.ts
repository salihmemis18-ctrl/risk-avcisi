"use client";

import { useCallback, useEffect, useState } from "react";
import type { Assessment, Site, SiteEvidence } from "@/core/types";
import { getRepo, type SiteRef } from "@/data";

export interface SiteData {
  site: Site;
  assessment: Assessment;
  evidence: SiteEvidence;
}

/** Bir kampüsün verisini yükler; reload() ile tazelenir. */
export function useSiteData(ref: SiteRef | null) {
  const [data, setData] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!ref) return;
    try {
      const repo = getRepo();
      const [site, assessment, evidence] = await Promise.all([
        repo.getSite(ref),
        repo.latestAssessment(ref),
        repo.getEvidence(ref),
      ]);
      if (!site || !assessment) throw new Error("Kampüs ya da değerlendirme bulunamadı.");
      setData({ site, assessment, evidence });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Veri yüklenemedi.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref?.orgId, ref?.siteId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload, setData };
}
