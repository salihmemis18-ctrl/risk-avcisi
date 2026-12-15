"use client";

// Dijital tesis: bloklar ve katlardan üretilen 3B kampüs görünümü.
// Gerçek mimari model değildir; blok ve kat bilgisinden temsili olarak çizilir.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Building, RiskLevel } from "@/core/types";
import { cellKey } from "@/core/building";

export interface CellInfo {
  level: RiskLevel | null;
  count: number;
  hot: boolean;
}

interface Props {
  building: Building;
  home: boolean;
  cells: Record<string, CellInfo>;
  selected: string | null;
  shaking: boolean;
  dim: boolean;
  onPick: (key: string) => void;
  /** Küçük önizlemede döndürme kapalı, sahne yavaşça kendi döner. */
  interactive?: boolean;
  /** Sahne arka planı (tanıtım sayfasında koyu). */
  backdrop?: string;
}

const LEVEL_HEX: Record<RiskLevel, number> = { kritik: 0xff3b1f, yuksek: 0xff8a1e, orta: 0xf2c230, dusuk: 0x3fd08a };
const FLOOR_H = 3.4;

/** Pencere dokusu: duvar, cam ve doğrama. */
function facadeTexture(kind: "okul" | "ev" | "salon"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = kind === "ev" ? "#efe6d6" : "#ece7de";
  g.fillRect(0, 0, 256, 128);
  // ince sıva dokusu
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.035})`;
    g.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
  }
  const win = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#cfc8ba";
    g.fillRect(x - 3, y - 3, w + 6, h + 6);
    const grd = g.createLinearGradient(x, y, x + w, y + h);
    grd.addColorStop(0, "#5f7a8f");
    grd.addColorStop(0.45, "#2c3e4d");
    grd.addColorStop(1, "#203039");
    g.fillStyle = grd;
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w * 0.45, y); g.lineTo(x, y + h * 0.7); g.closePath(); g.fill();
    g.fillStyle = "#e9e3d8";
    g.fillRect(x + w / 2 - 1.5, y, 3, h);
    g.fillRect(x, y + h * 0.35, w, 3);
    g.fillStyle = "#b8b0a2";
    g.fillRect(x - 5, y + h + 3, w + 10, 5);
  };
  if (kind === "salon") {
    g.fillStyle = "#d9d2c5"; g.fillRect(0, 0, 256, 24);
    for (let i = 0; i < 4; i++) win(14 + i * 62, 34, 46, 60);
  } else {
    win(22, 30, 82, 62);
    win(150, 30, 82, 62);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function labelSprite(text: string): THREE.Sprite {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = "600 34px Inter, system-ui, sans-serif";
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 40;
  c.width = w;
  c.height = 60;
  g.font = font;
  g.fillStyle = "rgba(12,14,16,0.78)";
  const r = 22;
  g.beginPath();
  g.roundRect(0, 4, w, 52, r);
  g.fill();
  g.fillStyle = "#ffffff";
  g.textBaseline = "middle";
  g.fillText(text, 20, 31);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(w / 22, 60 / 22, 1);
  s.renderOrder = 10;
  return s;
}

function pinSprite(level: RiskLevel | null, count: number): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const g = c.getContext("2d")!;
  const col = level ? `#${LEVEL_HEX[level].toString(16).padStart(6, "0")}` : "#3fd08a";
  g.fillStyle = "rgba(0,0,0,0.35)";
  g.beginPath(); g.ellipse(64, 150, 18, 6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = col;
  g.beginPath();
  g.arc(64, 58, 50, Math.PI * 0.85, Math.PI * 2.15);
  g.lineTo(64, 140);
  g.closePath();
  g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke();
  g.fillStyle = "#ffffff";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "800 54px Inter, system-ui, sans-serif";
  g.fillText(level ? (count > 9 ? "9+" : String(count)) : "✓", 64, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(3.4, 4.25, 1);
  s.renderOrder = 11;
  return s;
}

interface FloorRef { key: string; overlay: THREE.Mesh; edges: THREE.LineSegments }

export default function Building3D({ building, home, cells, selected, shaking, dim, onPick, interactive = true, backdrop = "#a9c2d6" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const floorsRef = useRef<FloorRef[]>([]);
  const pinsRef = useRef<{ key: string[]; sprite: THREE.Sprite; baseY: number; block: string }[]>([]);
  const state = useRef({ shaking, cells, selected, dim, shakeStart: 0 });
  const buildingKey = JSON.stringify(building);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  // Sahneyi bina değişince kur.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backdrop);
    scene.fog = new THREE.Fog(backdrop, 140, 320);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 800);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = 1.32;
    controls.minPolarAngle = 0.25;
    controls.enablePan = false;
    if (!interactive) {
      controls.enableRotate = false;
      controls.enableZoom = false;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.6;
    }

    // Işık
    scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x5b6b45, 1.15));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
    sun.position.set(-60, 90, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.far = 300;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    // Zemin
    const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ color: "#6f8f55", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const campus = new THREE.Group();
    scene.add(campus);

    // Yerleşim: çok katlılar ön sırada, tek katlılar arka sırada.
    const multi = building.blocks.map((b, i) => ({ b, i })).filter((x) => x.b.floors.length > 1);
    const single = building.blocks.map((b, i) => ({ b, i })).filter((x) => x.b.floors.length <= 1);
    type Placed = { i: number; name: string; floors: string[]; x: number; z: number; w: number; d: number; fh: number; kind: "okul" | "ev" | "salon" };
    const placed: Placed[] = [];
    const rowLayout = (list: { b: Building["blocks"][number]; i: number }[], z: number, gap: number, dims: (n: string) => { w: number; d: number; fh: number; kind: Placed["kind"] }) => {
      const ds = list.map((x) => dims(x.b.name));
      const total = ds.reduce((s, d) => s + d.w, 0) + gap * Math.max(0, ds.length - 1);
      let x = -total / 2;
      list.forEach((it, k) => {
        const d = ds[k];
        placed.push({ i: it.i, name: it.b.name, floors: it.b.floors, x: x + d.w / 2, z, w: d.w, d: d.d, fh: d.fh, kind: d.kind });
        x += d.w + gap;
      });
    };
    if (home) {
      // Ev: odalar iki sıra halinde bitişik, tek çatı altında.
      const list = building.blocks.map((b, i) => ({ b, i }));
      const cols = Math.max(1, Math.ceil(list.length / 2));
      const rw = 7, rd = 6.5;
      list.forEach((it, k) => {
        const r = Math.floor(k / cols), c = k % cols;
        placed.push({ i: it.i, name: it.b.name, floors: it.b.floors, x: (c - (cols - 1) / 2) * rw, z: (r - 0.5) * rd * (list.length > cols ? 1 : 0), w: rw, d: rd, fh: 3, kind: "ev" });
      });
    } else {
      rowLayout(multi, multi.length && single.length ? -14 : 0, 9, () => ({ w: 30, d: 13, fh: FLOOR_H, kind: "okul" }));
      rowLayout(single, multi.length ? 16 : 0, 7, (n) => {
        const big = /spor|salon|üretim|uretim|depo|atölye/i.test(n);
        if (big) return { w: 24, d: 16, fh: 7, kind: "salon" };
        if (/kazan|jeneratör|trafo|teknik/i.test(n)) return { w: 10, d: 8, fh: 4, kind: "salon" };
        return { w: 15, d: 11, fh: 4.4, kind: "salon" };
      });
    }

    // Avlu / yürüyüş alanı
    const minX = Math.min(...placed.map((p) => p.x - p.w / 2)) - 10;
    const maxX = Math.max(...placed.map((p) => p.x + p.w / 2)) + 10;
    const minZ = Math.min(...placed.map((p) => p.z - p.d / 2)) - 10;
    const maxZ = Math.max(...placed.map((p) => p.z + p.d / 2)) + 12;
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.2, maxZ - minZ), new THREE.MeshStandardMaterial({ color: home ? "#7f9c63" : "#c9c1b2", roughness: 0.95 }));
    plaza.position.set((minX + maxX) / 2, 0.1, (minZ + maxZ) / 2);
    plaza.receiveShadow = true;
    campus.add(plaza);
    // Bahçe kenar bordürü
    const curb = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX + 1.2, 0.3, maxZ - minZ + 1.2), new THREE.MeshStandardMaterial({ color: "#a49c8d" }));
    curb.position.copy(plaza.position).setY(0);
    if (!home) campus.add(curb);

    const texCache = new Map<string, THREE.CanvasTexture>();
    const tex = (kind: Placed["kind"], rep: number) => {
      const k = `${kind}:${rep}`;
      if (!texCache.has(k)) {
        const t = facadeTexture(kind);
        t.repeat.set(rep, 1);
        texCache.set(k, t);
      }
      return texCache.get(k)!;
    };
    const roofMat = new THREE.MeshStandardMaterial({ color: "#8d8a84", roughness: 0.9 });
    const slabMat = new THREE.MeshStandardMaterial({ color: "#d8d1c4", roughness: 0.8 });
    const baseMat = new THREE.MeshStandardMaterial({ color: "#9a9184", roughness: 0.9 });
    const floors: FloorRef[] = [];
    const pickables: THREE.Object3D[] = [];
    const pins: typeof pinsRef.current = [];

    const woodMat = new THREE.MeshStandardMaterial({ color: "#b98a5e", roughness: 0.7 });
    for (const p of placed) {
      const nFloors = Math.max(1, p.floors.length);
      const g = new THREE.Group();
      g.position.set(p.x, 0.2, p.z);
      campus.add(g);
      if (home) {
        // Kesit görünüm: çatısız oda, ahşap zemin, alçak duvarlar.
        const key = cellKey(p.i, -1);
        const floor = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.3, p.d), woodMat);
        floor.position.y = 0.35;
        floor.receiveShadow = true;
        floor.userData.key = key;
        g.add(floor);
        pickables.push(floor);
        const wallH = 2.6, t = 0.3;
        const wallMat = new THREE.MeshStandardMaterial({ map: tex("ev", 1), roughness: 0.8 });
        for (const [w, d, x, z] of [[p.w, t, 0, p.d / 2], [p.w, t, 0, -p.d / 2], [t, p.d, p.w / 2, 0], [t, p.d, -p.w / 2, 0]] as const) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
          wall.position.set(x, 0.5 + wallH / 2, z);
          wall.castShadow = true;
          wall.receiveShadow = true;
          g.add(wall);
        }
        const overlay = new THREE.Mesh(new THREE.BoxGeometry(p.w - 0.5, 0.12, p.d - 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
        overlay.position.y = 0.56;
        overlay.userData.key = key;
        g.add(overlay);
        pickables.push(overlay);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(p.w - 0.2, 0.2, p.d - 0.2)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
        edges.position.y = 0.6;
        g.add(edges);
        floors.push({ key, overlay, edges });
        const pin = pinSprite(null, 0);
        pin.position.set(p.x, 6, p.z);
        scene.add(pin);
        pins.push({ key: [key], sprite: pin, baseY: 6, block: p.name });
        const label = labelSprite(p.name);
        label.scale.multiplyScalar(0.8);
        label.position.set(p.x, 1.6, p.z + p.d / 4);
        scene.add(label);
        continue;
      }
      // Kaide
      const base = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.8, 0.5, p.d + 0.8), baseMat);
      base.position.y = 0.25;
      base.receiveShadow = true;
      g.add(base);
      for (let f = 0; f < nFloors; f++) {
        const key = cellKey(p.i, p.floors.length > 1 ? f : p.floors.length === 1 ? 0 : -1);
        const y0 = 0.5 + f * p.fh;
        const repX = Math.max(1, Math.round(p.w / (p.kind === "salon" ? 9 : 7)));
        const repZ = Math.max(1, Math.round(p.d / (p.kind === "salon" ? 9 : 7)));
        const side = new THREE.MeshStandardMaterial({ map: tex(p.kind, repX), roughness: 0.75 });
        const end = new THREE.MeshStandardMaterial({ map: tex(p.kind, repZ), roughness: 0.75 });
        const mats = [end, end, roofMat, roofMat, side, side];
        const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.fh, p.d), mats);
        box.position.y = y0 + p.fh / 2;
        box.castShadow = true;
        box.receiveShadow = true;
        box.userData.key = key;
        g.add(box);
        pickables.push(box);
        // Kat döşemesi çizgisi
        const slab = new THREE.Mesh(new THREE.BoxGeometry(p.w + 0.35, 0.28, p.d + 0.35), slabMat);
        slab.position.y = y0 + p.fh;
        slab.castShadow = true;
        g.add(slab);
        // Risk ışığı
        const overlay = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.7, p.fh * 0.86, p.d + 0.7),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
        );
        overlay.position.y = y0 + p.fh / 2;
        overlay.userData.key = key;
        g.add(overlay);
        pickables.push(overlay);
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(p.w + 0.9, p.fh * 0.92, p.d + 0.9)),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
        );
        edges.position.y = y0 + p.fh / 2;
        g.add(edges);
        floors.push({ key, overlay, edges });
      }
      const topY = 0.5 + nFloors * p.fh;
      // Çatı korkuluğu
      if (!home) {
      const parapetMat = new THREE.MeshStandardMaterial({ color: "#e6e0d5", roughness: 0.8 });
      for (const [w, d, x, z] of [[p.w + 0.35, 0.35, 0, p.d / 2], [p.w + 0.35, 0.35, 0, -p.d / 2], [0.35, p.d, p.w / 2, 0], [0.35, p.d, -p.w / 2, 0]] as const) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), parapetMat);
        m.position.set(x, topY + 0.6, z);
        m.castShadow = true;
        g.add(m);
      }
      }
      // Çatı ekipmanı
      if (p.kind !== "ev") {
        const unitMat = new THREE.MeshStandardMaterial({ color: "#b9bcbf", metalness: 0.3, roughness: 0.5 });
        for (let k = 0; k < Math.max(1, Math.floor(p.w / 12)); k++) {
          const u = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 1.8), unitMat);
          u.position.set(-p.w / 2 + 4 + k * 8, topY + 0.85, -p.d / 4);
          u.castShadow = true;
          g.add(u);
        }
      }
      // Giriş saçağı
      if (p.kind !== "ev") {
        const can = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 2.4), new THREE.MeshStandardMaterial({ color: "#5b6670" }));
        can.position.set(0, 0.5 + Math.min(p.fh, 3.2) - 0.2, p.d / 2 + 1.2);
        can.castShadow = true;
        g.add(can);
        const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.1), new THREE.MeshStandardMaterial({ color: "#2b3a45", roughness: 0.3, metalness: 0.4 }));
        door.position.set(0, 0.5 + 1.2, p.d / 2 + 0.06);
        g.add(door);
      }
      // İşaret ve ad
      const blockKeys = floors.filter((fr) => fr.key.startsWith(`${p.i}:`)).map((fr) => fr.key).concat(cellKey(p.i, -1));
      const pinY = home ? topY + 7.5 : topY + 5.2;
      const pin = pinSprite(null, 0);
      pin.position.set(p.x, pinY, p.z);
      scene.add(pin);
      pins.push({ key: blockKeys, sprite: pin, baseY: pinY, block: p.name });
      const label = labelSprite(p.name);
      if (home) label.position.set(p.x, pinY + 3.2, p.z);
      else label.position.set(p.x, 1.6, p.z + p.d / 2 + 4);
      scene.add(label);
    }
    if (home && placed.length) {
      const x0 = Math.min(...placed.map((p) => p.x - p.w / 2)), x1 = Math.max(...placed.map((p) => p.x + p.w / 2));
      const z0 = Math.min(...placed.map((p) => p.z - p.d / 2)), z1 = Math.max(...placed.map((p) => p.z + p.d / 2));
      // Bahçe çiti
      const fenceMat = new THREE.MeshStandardMaterial({ color: "#f1ece2" });
      const fx0 = x0 - 9, fx1 = x1 + 9, fz0 = z0 - 9, fz1 = z1 + 11;
      for (const [w, d, x, z] of [[fx1 - fx0, 0.2, (fx0 + fx1) / 2, fz0], [fx1 - fx0, 0.2, (fx0 + fx1) / 2, fz1], [0.2, fz1 - fz0, fx0, (fz0 + fz1) / 2], [0.2, fz1 - fz0, fx1, (fz0 + fz1) / 2]] as const) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), fenceMat);
        f.position.set(x, 0.55, z);
        f.castShadow = true;
        campus.add(f);
      }
    }
    floorsRef.current = floors;
    pinsRef.current = pins;

    // Ağaçlar (sabit tohumla)
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#6b4f37" });
    const leafMats = ["#4f7a3a", "#5c8a41", "#456d33"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));
    for (let k = 0; k < 46; k++) {
      const ang = rnd() * Math.PI * 2;
      const rx = (maxX - minX) / 2 + 8 + rnd() * 30;
      const rz = (maxZ - minZ) / 2 + 8 + rnd() * 30;
      const x = (minX + maxX) / 2 + Math.cos(ang) * rx;
      const z = (minZ + maxZ) / 2 + Math.sin(ang) * rz;
      const s = 0.8 + rnd() * 0.7;
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 2.4 * s, 6), trunkMat);
      trunk.position.y = 1.2 * s;
      trunk.castShadow = true;
      t.add(trunk);
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1 * s, 1), leafMats[k % 3]);
      crown.position.y = 3.6 * s;
      crown.castShadow = true;
      t.add(crown);
      t.position.set(x, 0, z);
      scene.add(t);
    }
    // Avluda birkaç küçük ağaç ve bank çizgisi
    for (let k = 0; k < 4 && !home; k++) {
      const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), leafMats[k % 3]);
      t.position.set(minX + 6 + k * ((maxX - minX - 12) / 3), 2.2, maxZ - 4);
      t.castShadow = true;
      scene.add(t);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.6, 6), trunkMat);
      tr.position.set(t.position.x, 1, t.position.z);
      scene.add(tr);
    }

    // Kamera kadrajı
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const span = Math.max(maxX - minX, (maxZ - minZ) * 1.4);
    controls.target.set(cx, home ? 2 : 5, cz);
    if (home) camera.position.set(cx + span * 0.32, span * 0.68, cz + span * 0.6);
    else camera.position.set(cx + span * 0.62, span * 0.62, cz + span * 0.95);
    if (!interactive) camera.position.sub(controls.target).multiplyScalar(0.72).add(controls.target);
    controls.minDistance = span * 0.35;
    controls.maxDistance = span * 2.4;
    controls.update();

    // Tıklama
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (!interactive) { pickRef.current(""); return; }
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const r = renderer.domElement.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      if (hit?.object.userData.key) pickRef.current(hit.object.userData.key as string);
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      const t = clock.getElapsedTime();
      const st = state.current;
      // Sarsıntı
      if (st.shaking) {
        if (!st.shakeStart) st.shakeStart = t;
        const k = Math.max(0, 1 - (t - st.shakeStart) / 4.2);
        const a = 0.55 * k;
        campus.position.set(Math.sin(t * 38) * a, 0, Math.cos(t * 29) * a * 0.7);
        campus.rotation.y = Math.sin(t * 21) * 0.004 * k;
      } else {
        st.shakeStart = 0;
        campus.position.set(0, 0, 0);
        campus.rotation.y = 0;
      }
      // Kat ışıkları
      for (const fr of floorsRef.current) {
        const info = st.cells[fr.key];
        const mat = fr.overlay.material as THREE.MeshBasicMaterial;
        const lm = fr.edges.material as THREE.LineBasicMaterial;
        if (info?.level && info.count > 0) {
          mat.color.setHex(LEVEL_HEX[info.level]);
          const pulse = (info.hot ? 0.38 + Math.sin(t * 6) * 0.22 : 0.3) * (home ? 1.9 : 1);
          mat.opacity = st.dim && !info.hot ? 0.06 : pulse;
        } else mat.opacity = 0;
        lm.opacity = st.selected === fr.key ? 0.95 : 0;
      }
      // İşaretler
      for (const pn of pinsRef.current) {
        const infos = pn.key.map((k) => st.cells[k]).filter(Boolean);
        const hot = infos.some((x) => x.hot);
        pn.sprite.position.y = pn.baseY + Math.sin(t * 2.2 + pn.baseY) * 0.35 + (hot ? Math.abs(Math.sin(t * 8)) * 0.6 : 0);
        const mat = pn.sprite.material as THREE.SpriteMaterial;
        mat.opacity = st.dim && !hot ? 0.25 : 1;
      }
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
    // Bina içeriği değişmedikçe sahneyi yeniden kurma (nesne kimliği her çizimde değişebilir).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingKey, home, interactive, backdrop]);

  // İşaret görsellerini bulgulara göre güncelle.
  useEffect(() => {
    state.current = { ...state.current, shaking, cells, selected, dim };
    for (const pn of pinsRef.current) {
      const infos = pn.key.map((k) => cells[k]).filter(Boolean);
      const count = infos.reduce((s, x) => s + x.count, 0);
      const order: RiskLevel[] = ["kritik", "yuksek", "orta", "dusuk"];
      const level = order.find((l) => infos.some((x) => x.level === l && x.count > 0)) ?? null;
      const sig = `${level}:${count}`;
      if (pn.sprite.userData.sig === sig) continue;
      pn.sprite.userData.sig = sig;
      const fresh = pinSprite(level, count);
      const old = pn.sprite.material as THREE.SpriteMaterial;
      old.map?.dispose();
      old.dispose();
      pn.sprite.material = fresh.material;
    }
  }, [cells, selected, shaking, dim]);

  return <div ref={host} style={{ width: "100%", height: "100%", touchAction: interactive ? "none" : "auto", cursor: interactive ? "grab" : "pointer" }} />;
}
