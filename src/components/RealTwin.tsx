"use client";

// Gerçek konum: Google'ın fotoğraf gerçekliğindeki 3B şehir verisi üzerinde kurumun binası ve çevresi.
// Konum adresle aranır (OpenStreetMap Nominatim); işaretler haritaya tıklanarak eklenir.

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TilesRenderer } from "3d-tiles-renderer";
import { CesiumIonAuthPlugin, GoogleCloudAuthPlugin, ReorientationPlugin } from "3d-tiles-renderer/plugins";
import s from "./realtwin.module.css";

export const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";
/** Google hesabı yoksa aynı fotoğraf gerçekliğindeki 3B veri Cesium ion üzerinden (ücretsiz hesap) gelir. */
export const ION_TOKEN = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ?? "";
const ION_GOOGLE_ASSET = "2275207";

type MarkType = "toplanma" | "cikis" | "kritik" | "tehlike";
const TYPES: Record<MarkType, { label: string; color: string; hint: string }> = {
  toplanma: { label: "Toplanma alanı", color: "#2fbf71", hint: "Deprem ve tahliyede herkesin buluşacağı yer" },
  cikis: { label: "Acil çıkış", color: "#3b82f6", hint: "Binadan dışarı açılan çıkış" },
  kritik: { label: "Kritik risk", color: "#ef4423", hint: "Sahada bulunan, hemen kapanması gereken eksik" },
  tehlike: { label: "Çevre tehlikesi", color: "#f2a516", hint: "Akaryakıt istasyonu, trafo, dere yatağı gibi" },
};

interface Mark { id: string; type: MarkType; label: string; p: [number, number, number] }
interface Loc { lat: number; lon: number; label: string }
interface Saved { loc: Loc | null; marks: Mark[] }

const RINGS = [100, 500];

function load(key: string): Saved {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null") ?? { loc: null, marks: [] };
  } catch {
    return { loc: null, marks: [] };
  }
}
function save(key: string, v: Saved) {
  try {
    window.localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* depolama dolu */
  }
}

export default function RealTwin({ storeKey, siteName, canEdit }: { storeKey: string; siteName: string; canEdit: boolean }) {
  const [data, setData] = useState<Saved>(() => (typeof window === "undefined" ? { loc: null, marks: [] } : load(storeKey)));
  const update = (v: Saved) => {
    setData(v);
    save(storeKey, v);
  };

  if (!GOOGLE_KEY && !ION_TOKEN) {
    return (
      <div className={s.empty}>
        <b>Gerçek konum görünümü için harita anahtarı gerekiyor</b>
        <span>Yönetici, Vercel ayarlarına <code>NEXT_PUBLIC_CESIUM_ION_TOKEN</code> (ya da Google anahtarı) ekledikten sonra bu bölüm açılır. O zamana kadar “Bina modeli” görünümünü kullanabilirsiniz.</span>
      </div>
    );
  }
  if (!data.loc) return <Search siteName={siteName} onPick={(loc) => update({ loc, marks: [] })} />;
  return <Scene key={`${data.loc.lat},${data.loc.lon}`} data={data} canEdit={canEdit} onChange={update} siteName={siteName} />;
}

// ---------------------------------------------------------------- adres arama

function Search({ siteName, onPick, onCancel }: { siteName: string; onPick: (l: Loc) => void; onCancel?: () => void }) {
  const [q, setQ] = useState(siteName);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ lat: string; lon: string; display_name: string }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function go(e?: React.FormEvent) {
    e?.preventDefault();
    if (q.trim().length < 3) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=tr&accept-language=tr&q=${encodeURIComponent(q.trim())}`);
      const j = await r.json();
      setRes(j);
      if (!j.length) setErr("Sonuç bulunamadı. Mahalle, ilçe ve il ekleyerek deneyin (ör. “Moda Caddesi, Kadıköy, İstanbul”).");
    } catch {
      setErr("Adres aranamadı. İnternet bağlantınızı kontrol edin.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.search}>
      <div className={s.searchHead}>
        <span className={s.kicker}>Gerçek konum</span>
        <h3>Binanız haritada nerede?</h3>
        <p>Okulun, binanın ya da sokağın adını yazın. Bulunca bina, bahçesi ve çevresi gerçek görüntüsüyle 3B açılır; toplanma alanını, çıkışları ve çevredeki tehlikeleri üzerine işaretlersiniz.</p>
      </div>
      <form onSubmit={go} className={s.searchRow}>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ör. Bağdat Caddesi, Kadıköy, İstanbul" aria-label="Adres" />
        <button type="submit" className="btn btn-ink" disabled={busy}>{busy ? "Aranıyor…" : "Ara"}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Vazgeç</button>}
      </form>
      {err && <p className={s.err}>{err}</p>}
      {res && res.length > 0 && (
        <ul className={s.results}>
          {res.map((r) => (
            <li key={`${r.lat},${r.lon}`}>
              <button type="button" onClick={() => onPick({ lat: +r.lat, lon: +r.lon, label: r.display_name.split(",").slice(0, 3).join(",") })}>
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className={s.credit}>Adres arama: © OpenStreetMap katkıcıları</p>
    </div>
  );
}

// ---------------------------------------------------------------- 3B sahne

function Scene({ data, canEdit, onChange, siteName }: { data: Saved; canEdit: boolean; onChange: (v: Saved) => void; siteName: string }) {
  const loc = data.loc!;
  const host = useRef<HTMLDivElement>(null);
  const tagLayer = useRef<HTMLDivElement>(null);
  const api = useRef<{ setRings: (on: boolean) => void; spin: (on: boolean) => void; reset: () => void; pick: (cb: ((p: THREE.Vector3) => void) | null) => void } | null>(null);
  const marksRef = useRef<Mark[]>(data.marks);
  marksRef.current = data.marks;

  const [ready, setReady] = useState(false);
  const [credits, setCredits] = useState("");
  const [rings, setRings] = useState(true);
  const [spin, setSpin] = useState(true);
  const [adding, setAdding] = useState<MarkType | null>(null);
  const [moveLoc, setMoveLoc] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    const W = () => el.clientWidth, H = () => el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W(), H());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#bcd3e6");
    const camera = new THREE.PerspectiveCamera(50, W() / H(), 1, 60000);
    camera.position.set(420, 520, 420);

    const tiles = new TilesRenderer();
    if (GOOGLE_KEY) tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: GOOGLE_KEY, autoRefreshToken: true }));
    else tiles.registerPlugin(new CesiumIonAuthPlugin({ apiToken: ION_TOKEN, assetId: ION_GOOGLE_ASSET, autoRefreshToken: true }));
    tiles.registerPlugin(new ReorientationPlugin({ lat: loc.lat * THREE.MathUtils.DEG2RAD, lon: loc.lon * THREE.MathUtils.DEG2RAD, recenter: true }));
    tiles.addEventListener("load-error", () => setFailed(true));
    // Ayrıntı seviyesi: düşük değer = daha keskin görüntü (önerilen ayar 20, bulanık kalıyordu).
    tiles.errorTarget = 6;
    tiles.addEventListener("load-tileset", () => {
      tiles.errorTarget = 6;
    });
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    tiles.addEventListener("load-model", (e: { scene?: THREE.Object3D }) => {
      e.scene?.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m?.map) {
          m.map.anisotropy = maxAniso;
          m.map.needsUpdate = true;
        }
      });
    });
    scene.add(tiles.group);
    (window as unknown as { __twin?: unknown }).__twin = { tiles, camera, scene };
    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, renderer);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 40;
    controls.maxDistance = 2500;
    controls.maxPolarAngle = THREE.MathUtils.degToRad(70);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;

    // yerden yükseklik: binanın tam ortasına aşağı doğru ışın
    const ray = new THREE.Raycaster();
    let groundY: number | null = null;
    // Harita yerine oturmadan önceki kaba küre isabetlerini at: İstanbul'da zemin ±1500 m içindedir.
    const findGround = () => {
      ray.set(new THREE.Vector3(0, 4000, 0), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects([tiles.group], true).find((h) => Math.abs(h.point.y) < 1500);
      return hit ? hit.point.y : null;
    };
    let touched = false;

    // tehlike halkaları
    const ringGroup = new THREE.Group();
    for (const r of RINGS) {
      const pts = Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2) * r, 0, Math.sin((i / 128) * Math.PI * 2) * r));
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: r === 100 ? "#ff7a45" : "#ffd166", dashSize: 8, gapSize: 6, depthTest: false, transparent: true, opacity: 0.95 }));
      line.computeLineDistances();
      line.renderOrder = 10;
      ringGroup.add(line);
    }
    ringGroup.visible = false;
    scene.add(ringGroup);

    // tıklama: sürükleme değilse yeri bul
    let pickCb: ((p: THREE.Vector3) => void) | null = null;
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      touched = true;
      down = { x: e.clientX, y: e.clientY };
      controls.autoRotate = false;
    };
    const onUp = (e: PointerEvent) => {
      if (!down || !pickCb) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const hit = ray.intersectObject(tiles.group, true)[0];
      if (hit) pickCb(hit.point.clone());
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resetView = () => {
      const g = groundY ?? 0;
      controls.target.set(0, g + 10, 0);
      camera.position.set(110, g + 300, 230);
      controls.update();
    };

    api.current = {
      setRings: (on) => {
        ringGroup.visible = on && groundY != null;
      },
      spin: (on) => {
        controls.autoRotate = on;
      },
      reset: resetView,
      pick: (cb) => {
        pickCb = cb;
      },
    };

    // etiketleri ekrana yansıt
    const v = new THREE.Vector3();
    const placeTags = () => {
      const layer = tagLayer.current;
      if (!layer) return;
      for (const node of Array.from(layer.children) as HTMLElement[]) {
        const id = node.dataset.id!;
        let pos: [number, number, number] | null = null;
        if (id.startsWith("ring")) {
          const r = +id.slice(4);
          pos = groundY == null || !ringGroup.visible ? null : [r * 0.7071, groundY, r * 0.7071];
        } else if (id === "center") pos = groundY == null ? null : [0, groundY + 6, 0];
        else pos = marksRef.current.find((m) => m.id === id)?.p ?? null;
        if (!pos) {
          node.style.display = "none";
          continue;
        }
        v.set(pos[0], pos[1], pos[2]).project(camera);
        if (v.z > 1) {
          node.style.display = "none";
          continue;
        }
        node.style.display = "";
        node.style.transform = `translate(${((v.x + 1) / 2) * W()}px, ${((1 - v.y) / 2) * H()}px)`;
      }
    };

    let raf = 0, t = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      // İlk 30 saniye zemini ara ve ayrıntı geldikçe düzelt; kullanıcı dokunduysa kamerayı oynatma.
      if (++t % 30 === 0 && t < 1800) {
        const g = findGround();
        if (g != null && (groundY == null || Math.abs(g - groundY) > 4)) {
          const first = groundY == null;
          groundY = g;
          ringGroup.position.y = g + 1.5;
          if (first) ringGroup.visible = true;
          if (first || !touched) resetView();
          if (first) setReady(true);
        }
      }
      if (t % 60 === 0) {
        const a = tiles.getAttributions().filter((x) => x.type === "string").map((x) => String(x.value)).join(" ");
        setCredits(a);
      }
      if (tiles.errorTarget !== 6) tiles.errorTarget = 6;
      controls.update();
      camera.updateMatrixWorld();
      tiles.update();
      renderer.render(scene, camera);
      placeTags();
    };
    tick();

    const ro = new ResizeObserver(() => {
      renderer.setSize(W(), H());
      camera.aspect = W() / H();
      camera.updateProjectionMatrix();
      tiles.setResolutionFromRenderer(camera, renderer);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      tiles.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [loc.lat, loc.lon]);

  useEffect(() => {
    api.current?.setRings(rings);
  }, [rings, ready]);
  useEffect(() => {
    api.current?.spin(spin);
  }, [spin]);
  useEffect(() => {
    if (!adding) {
      api.current?.pick(null);
      return;
    }
    api.current?.pick((p) => {
      const n = data.marks.filter((m) => m.type === adding).length + 1;
      onChange({ ...data, marks: [...data.marks, { id: `m${Date.now()}`, type: adding, label: `${TYPES[adding].label}${n > 1 ? ` ${n}` : ""}`, p: [p.x, p.y + 2, p.z] }] });
      setAdding(null);
    });
  }, [adding, data, onChange]);

  const counts = useMemo(() => Object.fromEntries((Object.keys(TYPES) as MarkType[]).map((k) => [k, data.marks.filter((m) => m.type === k).length])), [data.marks]);

  if (moveLoc) return <Search siteName={siteName} onPick={(l) => { setMoveLoc(false); onChange({ loc: l, marks: [] }); }} onCancel={() => setMoveLoc(false)} />;

  return (
    <div className={s.wrap}>
      <div className={s.stage}>
        <div ref={host} className={`${s.canvas} ${adding ? s.picking : ""}`} />
        <div ref={tagLayer} className={s.tags} aria-hidden="true">
          <div data-id="center" className={s.center}><span>{siteName}</span></div>
          {RINGS.map((r) => <div key={r} data-id={`ring${r}`} className={s.ringTag}>{r} m</div>)}
          {data.marks.map((m) => (
            <div key={m.id} data-id={m.id} className={s.pin} style={{ ["--c" as string]: TYPES[m.type].color }}>
              <i />
              <span>{m.label}</span>
            </div>
          ))}
        </div>

        <div className={s.topbar}>
          <div className={s.place}>
            <span className={s.kicker}>Gerçek konum</span>
            <b>{loc.label}</b>
          </div>
          <div className={s.tools}>
            <button type="button" className={s.chipBtn} aria-pressed={rings} onClick={() => setRings(!rings)}>Tehlike halkaları</button>
            <button type="button" className={s.chipBtn} aria-pressed={spin} onClick={() => setSpin(!spin)}>Döndür</button>
            <button type="button" className={s.chipBtn} onClick={() => api.current?.reset()}>Ortala</button>
          </div>
        </div>

        {!ready && !failed && <div className={s.loading}><span className={s.spinner} />Şehir verisi yükleniyor…</div>}
        {failed && !ready && <div className={s.loading}>Görüntü yüklenemedi. Harita anahtarının bu adres için açık olduğunu kontrol edin.</div>}
        {adding && <div className={s.hint}>Haritada <b>{TYPES[adding].label}</b> yerine dokunun · <button type="button" onClick={() => setAdding(null)}>Vazgeç</button></div>}

        <div className={s.credits}>
          {!GOOGLE_KEY && <b>Cesium ion · </b>}<b>Google</b> {credits}
        </div>
      </div>

      <div className={s.side}>
        <div className={s.legend}>
          {(Object.keys(TYPES) as MarkType[]).map((k) => (
            <div key={k} className={s.legendRow}>
              <span className={s.dot} style={{ background: TYPES[k].color }} />
              <div>
                <b>{TYPES[k].label}</b>
                <small>{TYPES[k].hint}</small>
              </div>
              <em>{counts[k]}</em>
              {canEdit && <button type="button" className="btn btn-sm" onClick={() => setAdding(k)} aria-pressed={adding === k}>Ekle</button>}
            </div>
          ))}
        </div>
        <p className={s.note}>Kesik çizgili halkalar binadan 100 ve 500 metreyi gösterir. Akaryakıt istasyonu, trafo, yoğun trafik ya da dere yatağı bu halkaların içindeyse çevre riskidir.</p>
        {data.marks.length > 0 && (
          <ul className={s.list}>
            {data.marks.map((m) => (
              <li key={m.id}>
                <span className={s.dot} style={{ background: TYPES[m.type].color }} />
                {canEdit ? (
                  <input value={m.label} aria-label="İşaret adı" onChange={(e) => onChange({ ...data, marks: data.marks.map((x) => (x.id === m.id ? { ...x, label: e.target.value } : x)) })} />
                ) : (
                  <span>{m.label}</span>
                )}
                {canEdit && <button type="button" aria-label="Sil" onClick={() => onChange({ ...data, marks: data.marks.filter((x) => x.id !== m.id) })}>×</button>}
              </li>
            ))}
          </ul>
        )}
        {canEdit && <button type="button" className="btn btn-sm" onClick={() => setMoveLoc(true)}>Konumu değiştir</button>}
        <p className={s.small}>Görüntü Google’ın uydu ve hava fotoğraflarından üretilir; güncel olmayabilir. İşaretler bu cihazda saklanır.</p>
      </div>
    </div>
  );
}
