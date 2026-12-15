"use client";

import { Model } from "@/components/BuildingModel";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { PageHelp } from "@/components/Guide";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { useOrgData } from "@/components/useOrgData";
import st from "@/components/building.module.css";


export default function BinaPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();

  return (
    <Shell active="bina">
      {(m) => {
        if (!allowed(m, "finding.view")) return <Redirect to="/profil" />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        return (
          <>
            <header className={st.head}>
              <span className="label">{org.name} · {row.site.name}</span>
              <h1>{m.segment === "ev" ? "Ev modeli" : "Bina modeli"}</h1>
              {rows.length > 1 && (
                <div className={st.sites}>
                  {rows.map((r) => (
                    <button key={r.site.id} type="button" className={`btn ${r.site.id === row.site.id ? "btn-ink" : ""}`} onClick={() => setSelected(r.site.id)}>
                      {r.site.name}
                    </button>
                  ))}
                </div>
              )}
            </header>
            <PageHelp id="bina">
              <p>Taramada bulunan eksikler, sahada yazılan yere göre ilgili bloğa ve kata yerleşir. <b>Kırmızı</b> acil, <b>turuncu</b> yüksek, <b>sarı</b> orta, <b>yeşil</b> eksik bulunmayan yer.</p>
              <p><b>“Deprem senaryosunu oynat”</b> düğmesi, sarsıntı sırasında ve hemen sonrasında hangi eksiklerin can yakacağını sırayla gösterir. Bu bir yapısal analiz değildir; binanın sağlamlığı hakkında bilgi vermez.</p>
            </PageHelp>
            <Model key={row.site.id} row={row} segment={m.segment} canEdit={allowed(m, "org.manage")} onSaved={reload} orgId={org.id} />
          </>
        );
      }}
    </Shell>
  );
}

