import { createDemoRepo } from "./demo-repo";
import { createFirebaseRepo } from "./firebase-repo";
import { demoActive } from "./mode";
import type { Repo } from "./repo";

let repo: Repo | undefined;

/** Firebase ayarları varsa gerçek depo, yoksa demo. */
export function getRepo(): Repo {
  if (!repo) repo = demoActive() ? createDemoRepo() : createFirebaseRepo();
  return repo;
}

export const DEMO_REF = { orgId: "ornek", siteId: "kadikoy" };
export type { Repo, SiteRef } from "./repo";
