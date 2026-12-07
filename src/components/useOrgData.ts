"use client";

import { useCallback, useEffect, useState } from "react";
import { summarize } from "@/core/scoring";
import type { Assessment, FindingRecord, Org, Site, SiteEvidence } from "@/core/types";
import { getRepo } from "@/data";

export interface SiteRow {
  site: Site;
  assessment: Assessment;
  evidence: SiteEvidence;
  records: Record<string, FindingRecord>;
  s: ReturnType<typeof summarize>;
}

/** Kurumun tüm kampüsleri, özetleriyle birlikte. */
export function useOrgData(orgId: string | null | undefined) {
  const [org, setOrg] = useState<Org | null>(null);
  const [rows, setRows] = useState<SiteRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!orgId) return;
    try {
      const repo = getRepo();
      const [o, sites] = await Promise.all([repo.getOrg(orgId), repo.listSites(orgId)]);
      const loaded = await Promise.all(
        sites.map(async (site) => {
          const ref = { orgId, siteId: site.id };
          const [assessment, evidence, records] = await Promise.all([
            repo.latestAssessment(ref),
            repo.getEvidence(ref),
            repo.getFindingRecords(ref),
          ]);
          if (!assessment) return null;
          return { site, assessment, evidence, records, s: summarize(assessment, evidence, new Date(), records) };
        }),
      );
      setOrg(o);
      setRows(loaded.filter((r): r is SiteRow => r !== null));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Veri yüklenemedi.");
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { org, rows, error, reload: load };
}

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }) : "—";

export const fmtDateLong = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "—";
