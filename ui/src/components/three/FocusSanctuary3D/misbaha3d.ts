// T-tasbi7 l-7a9i9i (3D): khit d l-7rir, 33 7abba m-lass9in, 2 fwasel, chahid (manara) w chorraba b khyout.
//  - Kol 7abba = geometry wa7da (jism + dhab f nefs l-mesh, attribute aGold) -> ga3 l-7abbat f draw call WA7ED.
//  - L-7arakat (fragh, mouja, derba) mn lib/misbaha/strand.ts; l-matrices kay-t-7esbou ghir mli chi 7aja kat-t7errek.
//  - Nefs l-geometries w l-matière kay-t-sta3mlou f bake.ts bach n-rsemou l-7abbat dyal 2D.
// Mi9yas: 1 = pitch (toul dyal 7abba m3a l-khit). Y = l-khit, X = l-berra, Z = l fo9 (l-3in).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BeadKind } from "@/lib/misbahaStyle";
import { SEP_SLOTS, SLOTS, slotOfBead, BEADS, beadGlow, type Flow, type Strand, type StrandPoint } from "@/lib/misbaha/strand";

const V = (x: number, y: number) => new THREE.Vector2(Math.max(0.0001, x), y);

/* ==================== Geometries ==================== */
/** Kat-wjed geometry l l-merge: index + aGold (0 = 7jer, 1 = dhab) */
const part = (g: THREE.BufferGeometry, gold = 0) => {
  const n = g.attributes.position.count;
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  g.setAttribute("aGold", new THREE.BufferAttribute(new Float32Array(n).fill(gold), 1));
  return g;
};
const join = (...parts: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
};
/** Toul 1 m3a l-khit, w ch3a3 ma y-fout-ch 0.66 */
const fit = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(0, -(b.min.y + b.max.y) / 2, 0);
  const r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z);
  const k = Math.min(0.985 / (b.max.y - b.min.y), 0.66 / r);
  return g.scale(k, k, k);
};
/** Ghoti9at dhab f j-jouj jihat */
const caps = (y: number, r: number, h = 0.05, seg = 14) =>
  [1, -1].map((s) => part(new THREE.CylinderGeometry(s > 0 ? r * 0.55 : r, s > 0 ? r : r * 0.55, h, seg).translate(0, s * y, 0), 1));
const lathe = (pts: THREE.Vector2[], seg: number) => new THREE.LatheGeometry(pts, seg);
/** Koura b ch3a3 metbeddel: f(theta m3a l-khit 0..PI, phi 7awlo) */
const blob = (f: (th: number, ph: number) => number, ws: number, hs: number) => {
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = f(Math.acos(Math.max(-1, Math.min(1, y))), Math.atan2(z, x));
    p.setXYZ(i, x * r, y * r, z * r);
  }
  g.computeVertexNormals();
  return g;
};
const starShape = (ro: number, ri: number, n = 16) => {
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? ri : ro; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  sh.closePath();
  return sh;
};

export const beadGeometry = (kind: BeadKind, low: boolean): THREE.BufferGeometry => {
  const W = low ? 16 : 26, H = low ? 12 : 18;
  const sphere = (r: number, w = W, h = H) => new THREE.SphereGeometry(r, w, h);
  const raw = (): THREE.BufferGeometry => {
    switch (kind) {
      case "amber": return part(sphere(1).scale(0.76, 1, 0.76)); // zitouni
      case "wood": {
        const pts = [V(0, -1)];
        for (let i = 0; i <= 12; i++) { const k = -1 + i / 6; pts.push(V(1.04 * (1 - 0.3 * Math.pow(Math.abs(k), 2.6)), k)); }
        pts.push(V(0, 1));
        return join(part(lathe(pts, low ? 16 : 26)), ...caps(1.02, 0.56, 0.12));
      }
      case "crystal": { const g = new THREE.IcosahedronGeometry(1, 1).scale(0.98, 0.94, 0.98); g.computeVertexNormals(); return part(g); }
      case "pearl": return part(sphere(1, low ? 18 : 30, low ? 14 : 22));
      case "coral": return part(new THREE.CapsuleGeometry(0.62, 0.7, low ? 4 : 8, W));
      case "silver": {
        const pts: THREE.Vector2[] = [], n = low ? 26 : 44;
        for (let i = 0; i <= n; i++) { const th = (i / n) * Math.PI; pts.push(V(Math.sin(th) * (1 - 0.09 * Math.pow(Math.abs(Math.sin(th * 6)), 6)), -Math.cos(th) * 0.95)); }
        return part(lathe(pts, low ? 18 : 30));
      }
      case "star": {
        const g = new THREE.ExtrudeGeometry(starShape(1, 0.66), { depth: 0.42, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.13, bevelSegments: low ? 1 : 2, curveSegments: 1 }).translate(0, 0, -0.21);
        return join(part(g), part(new THREE.SphereGeometry(0.3, 14, 10).scale(1, 1, 0.5).translate(0, 0, 0.4), 1));
      }
      case "cube": return part(new RoundedBoxGeometry(1.24, 1.24, 1.24, low ? 2 : 4, 0.24).rotateY(Math.PI / 4));
      case "glow": return part(sphere(1));
      case "hilal": {
        // 9aws l-berra (r 1) + 9aws l-dakhel (r 0.74, mzi7 0.45): l-9rouna kay-chedou l-khit, m-ftou7 l l-berra
        const sh = new THREE.Shape().absarc(0, 0, 1, 0.7556, Math.PI * 2 - 0.7556, false).absarc(0.45, 0, 0.74, Math.PI * 2 - 1.186, 1.186, true);
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.08, bevelSegments: low ? 1 : 3, curveSegments: low ? 18 : 30 }).translate(0, 0, -0.18);
        const st = new THREE.ExtrudeGeometry(starShape(0.34, 0.15, 10), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.04, bevelSegments: 1 }).translate(0.5, 0, -0.06);
        return join(part(g), part(st, 1));
      }
      case "kawkab": return join(
        part(sphere(0.78)),
        part(new THREE.TorusGeometry(1.14, 0.085, low ? 6 : 8, low ? 30 : 48).scale(1, 1, 0.5).rotateX(Math.PI / 2 - 0.62).rotateZ(0.16), 1));
      case "almas": {
        const g = lathe([V(0, -0.86), V(1, -0.1), V(1, 0.04), V(0.66, 0.42), V(0, 0.42)], 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8).toNonIndexed();
        g.computeVertexNormals();
        return part(g);
      }
      /* ---------- Round 10 ---------- */
      case "aqeeq": { // 3a9i9: barmil twil m-sqol, khtout tab3iya
        const pts = [V(0, -1)];
        for (let i = 0; i <= 16; i++) { const k = -1 + i / 8; pts.push(V(0.3 + 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), 2.4))), k)); }
        pts.push(V(0, 1));
        return join(part(lathe(pts, W)), ...caps(1.0, 0.36, 0.1));
      }
      case "melon": // 7abba m-fel9a (dlou3 b7al l-bettikh), ferdat dhab
        return join(part(blob((th, ph) => 1 - 0.17 * Math.pow(Math.abs(Math.cos(ph * 4)), 5) * Math.sin(th), low ? 32 : 56, H)), ...caps(0.98, 0.42, 0.12));
      case "zellige": { // Mwechour m-tmen, b najma dhahbiya f l-wjeh
        const prism = new THREE.CylinderGeometry(0.94, 0.94, 1.5, 8, 1).rotateY(Math.PI / 8).toNonIndexed(); prism.computeVertexNormals();
        const faces = Array.from({ length: 8 }, (_, i) => part(new THREE.ExtrudeGeometry(starShape(0.3, 0.2), { depth: 0.05, bevelEnabled: false }).translate(0, 0, 0.855).rotateY((i / 8) * Math.PI * 2), 1));
        return join(part(prism), ...faces, ...[0.8, -0.8].map((y) => part(new THREE.CylinderGeometry(0.98, 0.98, 0.12, 8).rotateY(Math.PI / 8).translate(0, y, 0), 1)));
      }
      case "qubba": { // Qobba dyal l-masjid: l-basla l l-berra, hilal dhab
        const p = [V(0, -0.5), V(0.86, -0.5), V(0.86, -0.36), V(0.8, -0.3)];
        for (let i = 0; i <= 14; i++) { const k = i / 14; p.push(V((0.84 + 0.2 * Math.sin(k * Math.PI * 0.62)) * Math.pow(Math.cos(k * Math.PI / 2), 0.72), -0.26 + 1.28 * Math.pow(k, 1.12))); }
        const dome = lathe(p, low ? 18 : 32), pos = dome.attributes.position; // dlou3 khfifa
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = y > -0.28 ? 1 - 0.07 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 4)), 3) : 1; pos.setXYZ(i, x * r, y, z * r); }
        dome.computeVertexNormals();
        const g = join(part(dome),
          part(new THREE.CylinderGeometry(0.92, 0.96, 0.16, 20).translate(0, -0.5, 0), 1),
          part(new THREE.SphereGeometry(0.1, 10, 8).translate(0, 1.1, 0), 1),
          part(new THREE.TorusGeometry(0.13, 0.04, 6, 14, Math.PI * 1.4).rotateZ(Math.PI * 0.8).translate(0, 1.32, 0), 1));
        return g.rotateZ(-Math.PI / 2).translate(-0.24, 0, 0); // l-qimma l l-berra (X)
      }
      case "fanous": { // Fanous: zjaj kay-dwi + 9fes dhab
        const glass = lathe([V(0, -0.62), V(0.5, -0.62), V(0.8, -0.1), V(0.8, 0.12), V(0.5, 0.62), V(0, 0.62)], 6).toNonIndexed(); glass.computeVertexNormals();
        const bars = Array.from({ length: 6 }, (_, i) => {
          const c = new THREE.CatmullRomCurve3([[0.52, -0.64], [0.84, -0.1], [0.84, 0.12], [0.52, 0.64]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "catmullrom", 0.1);
          return part(new THREE.TubeGeometry(c, low ? 5 : 8, 0.055, 5).rotateY((i / 6) * Math.PI * 2 + Math.PI / 2), 1);
        });
        return join(part(glass), ...bars, ...[1, -1].map((s) => part(new THREE.CylinderGeometry(s > 0 ? 0.2 : 0.62, s > 0 ? 0.62 : 0.2, 0.26, 12).translate(0, s * 0.74, 0), 1)));
      }
      case "ward": { // Warda: qalb + 2 dwayer dyal l-wra9
        const petal = (r: number, a: number, out: number, z: number, tilt: number) =>
          part(new THREE.SphereGeometry(r, low ? 8 : 12, low ? 6 : 9).scale(1, 0.92, 0.34).rotateY(-tilt).translate(out, 0, z).rotateZ(a));
        const ps: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 6; i++) ps.push(petal(0.5, (i / 6) * Math.PI * 2, 0.58, -0.06, 0.25));
        for (let i = 0; i < 5; i++) ps.push(petal(0.38, (i / 5) * Math.PI * 2 + 0.4, 0.33, 0.18, 0.65));
        return join(...ps, part(new THREE.SphereGeometry(0.2, 12, 9).translate(0, 0, 0.34), 1));
      }
      case "qatra": { // Qatra dyal l-ma: l-madya l l-berra
        const p: THREE.Vector2[] = [];
        for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; p.push(V(0.92 * Math.sin(a) * Math.pow(Math.sin(a / 2), 0.9) * 1.12, 1.22 * Math.cos(a))); }
        return join(part(lathe(p.reverse(), W).rotateZ(-Math.PI / 2).translate(0.06, 0, 0)), ...caps(0.86, 0.3, 0.18));
      }
      case "filigree": { // Sel9 dhab m-dfour 7awl jawhara
        const wires = Array.from({ length: low ? 4 : 6 }, (_, i) => part(new THREE.TorusGeometry(0.95, 0.05, 5, low ? 20 : 32).rotateY((i / (low ? 4 : 6)) * Math.PI), 1));
        const belts = [0.44, 0, -0.44].map((y) => part(new THREE.TorusGeometry(Math.sqrt(0.94 - y * y), 0.055, 5, low ? 20 : 32).rotateX(Math.PI / 2).translate(0, y, 0), 1));
        return join(part(sphere(0.84)), ...wires, ...belts, ...caps(0.96, 0.32, 0.12));
      }
      default: return join(part(sphere(1).scale(1, 0.86, 1)), ...caps(0.86, 0.5, 0.16)); // gem
    }
  };
  return fit(raw());
};

/** Fasil: 3 dyal l-7l9at dhab + jawhara m-9at3a */
const separatorGeometry = (low: boolean) => {
  const n = low ? 18 : 28;
  return join(
    part(lathe([V(0, -0.2), V(0.4, -0.2), V(0.56, 0), V(0.4, 0.2), V(0, 0.2)], n)),
    ...[-0.33, 0.33].map((y) => part(new THREE.TorusGeometry(0.4, 0.11, low ? 6 : 10, n).rotateX(Math.PI / 2).translate(0, y, 0), 1)),
    part(new THREE.CylinderGeometry(0.24, 0.24, 0.96, 12), 1));
};
/** Chahid = manara: 7l9a 3la l-khit, sari twil, balcon, qobba (l l-berra, X). Toul: IMAM_LEN */
export const IMAM_LEN = 2.72;
const imamGeometry = (low: boolean) => {
  const n = low ? 16 : 28;
  const y = (g: THREE.BufferGeometry) => g.rotateZ(-Math.PI / 2); // Y -> X
  return join(
    part(new THREE.SphereGeometry(0.44, n, low ? 10 : 16).scale(1, 1.08, 1), 1),
    y(part(lathe([V(0, 0.36), V(0.3, 0.36), V(0.36, 0.5), V(0.24, 0.62), V(0, 0.62)], n), 1)),
    y(part(lathe([V(0.23, 0.6), V(0.3, 0.74), V(0.335, 1.05), V(0.3, 1.4), V(0.24, 1.6)], n))),
    y(part(lathe([V(0, 1.56), V(0.4, 1.58), V(0.42, 1.7), V(0.25, 1.76), V(0.25, 1.94), V(0.36, 1.98), V(0.34, 2.06), V(0, 2.08)], n), 1)),
    y(part(lathe([V(0.27, 2.04), V(0.33, 2.2), V(0.25, 2.42), V(0.12, 2.54)], n))),
    y(part(lathe([V(0, 2.5), V(0.17, 2.52), V(0.2, 2.62), V(0.12, IMAM_LEN), V(0, IMAM_LEN)], n), 1)));
};

/* ==================== Textures sghar (grayscale: kay-t-dreb f l-lon) ==================== */
const kindTexture = (kind: BeadKind) => {
  if (!["wood", "aqeeq", "amber", "coral", "pearl"].includes(kind)) return null;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = kind === "wood" ? "#d0d0d0" : "#e4e4e4"; g.fillRect(0, 0, 128, 128);
  if (kind === "wood" || kind === "aqeeq") {
    // U = 7awl l-7abba, V = m3a l-khit. Aqeeq: tabaqat bayda / ghamqa
    for (let i = 0; i < (kind === "wood" ? 44 : 15); i++) {
      const y = r() * 128, w = kind === "wood" ? 0.6 + r() * 2 : 1.5 + r() * 8, lt = kind === "aqeeq" && r() > 0.55;
      g.strokeStyle = lt ? `rgba(255,255,255,${0.4 + r() * 0.5})` : `rgba(30,16,8,${0.12 + r() * 0.34})`; g.lineWidth = w;
      g.beginPath();
      for (let x = -2; x <= 130; x += 4) g.lineTo(x, y + Math.sin((x / 128) * Math.PI * 2 + i) * (kind === "wood" ? 3 : 5) + Math.sin((x / 64) * Math.PI * 2 + i * 2) * 2);
      g.stroke();
    }
  } else {
    // Kahraman: s7ab w 7boub dakhel · marjan / lou2lou2: tbeddil khfif
    const a = kind === "amber" ? 0.34 : 0.1;
    for (let i = 0; i < 26; i++) {
      const x = r() * 128, y = r() * 128, R = 8 + r() * 26;
      for (const ox of [-128, 0, 128]) {
        const q = g.createRadialGradient(x + ox, y, 0, x + ox, y, R);
        q.addColorStop(0, r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,30,10,${a})`); q.addColorStop(1, "rgba(128,128,128,0)");
        g.fillStyle = q; g.fillRect(0, 0, 128, 128);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
};

/* ==================== Matière ==================== */
/** metal · roughness · dow dakhli · chfafiya (dow mn l-lour) · 7achiya (fresnel) · env */
const SURF: Record<BeadKind, [number, number, number, number, number, number]> = {
  gem: [0.25, 0.1, 0.1, 0.5, 0.35, 0.59],
  amber: [0, 0.14, 0.07, 0.8, 0.3, 0.41],
  wood: [0, 0.42, 0.05, 0, 0.12, 0.36],
  crystal: [0.1, 0.03, 0.08, 0.7, 0.5, 0.9],
  pearl: [0.12, 0.2, 0.08, 0.14, 0.45, 0.54],
  coral: [0, 0.34, 0.08, 0.15, 0.2, 0.41],
  silver: [1, 0.24, 0.03, 0, 0.15, 1.27],
  star: [0.6, 0.2, 0.08, 0.1, 0.25, 0.55],
  cube: [0.05, 0.12, 0.08, 0.2, 0.25, 0.54],
  glow: [0, 0.4, 0.75, 0.3, 0.6, 0.23],
  hilal: [0.7, 0.2, 0.08, 0, 0.25, 0.55],
  kawkab: [0.15, 0.28, 0.1, 0.25, 0.7, 0.5],
  almas: [0.12, 0.02, 0.08, 0.75, 0.45, 1.03],
  aqeeq: [0, 0.1, 0.08, 0.6, 0.3, 0.54],
  melon: [0.15, 0.16, 0.08, 0.45, 0.3, 0.54],
  zellige: [0.05, 0.1, 0.1, 0.1, 0.3, 0.59],
  qubba: [0.2, 0.18, 0.08, 0.15, 0.3, 0.54],
  fanous: [0, 0.25, 0.6, 0.55, 0.2, 0.36],
  ward: [0, 0.38, 0.1, 0.45, 0.45, 0.36],
  qatra: [0.35, 0.03, 0.04, 0.55, 0.5, 0.81],
  filigree: [0.2, 0.08, 0.16, 0.6, 0.35, 0.63],
};
const FACET: BeadKind[] = ["crystal", "almas"];
export type BeadMaterial = THREE.MeshStandardMaterial & { userData: { boost: { value: number } } };
export const beadMaterial = (kind: BeadKind, env: THREE.Texture | null): BeadMaterial => {
  const [metalness, roughness, em, trans, rim, envI] = SURF[kind] ?? SURF.gem;
  const boost = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness, roughness, envMap: env, envMapIntensity: envI, map: kindTexture(kind), flatShading: kind === "crystal" }) as BeadMaterial;
  m.userData = { boost };
  m.onBeforeCompile = (s) => {
    s.uniforms.uK = { value: new THREE.Vector4(em, trans, rim, FACET.includes(kind) ? 1 : 0) };
    s.uniforms.uBoost = boost;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aGold;\nvarying float vGold;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGold = aGold;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGold;\nuniform vec4 uK;\nuniform float uBoost;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nvec3 stone = diffuseColor.rgb;\ndiffuseColor.rgb = mix(stone * (1.0 - 0.8 * uK.w), vec3(1.0, 0.62, 0.17), vGold);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1.0, vGold);\nroughnessFactor = mix(roughnessFactor, 0.24, vGold);")
      // Dow li kay-dkhol mn l-fo9 l-iser w kay-khrej mn l-ta7t l-limen (kahraman, billawr) + 7achiya
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float thru = pow(clamp(dot(normal, vec3(0.5, -0.62, 0.45)), 0.0, 1.0), 2.0);
        // Facettes: kol wjeh b dow dyalo (billawr, almas)
        float fc = 0.5 + 0.5 * sin(dot(normal, vec3(23.0, 31.0, 17.0)));
        stone *= mix(1.0, 0.12 + 0.95 * fc * fc, uK.w);
        totalEmissiveRadiance += (1.0 - vGold) * (stone * (uK.x * (0.45 + 0.9 * ndv * ndv) + uK.w * 0.3 + uK.y * thru + uBoost) + (stone * 0.7 + 0.08) * uK.z * pow(1.0 - ndv, 3.0));
        totalEmissiveRadiance += vGold * vec3(1.0, 0.62, 0.17) * (0.07 + uBoost * 0.5);`);
  };
  m.customProgramCacheKey = () => "ltd-bead-v2";
  return m;
};
/** Dow dyal studio l t-tasbi7 (nefso f 3D w f bake 2D) */
export const beadLights = () => {
  const amb = new THREE.AmbientLight(0xffffff, 0.2);
  const key = new THREE.DirectionalLight(0xfff0d2, 2); key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight(0x8fc4ff, 0.9); rim.position.set(6, -3, 3);
  return { amb, key, rim };
};

const GOLD = new THREE.Color(0xeda928), WHITE = new THREE.Color(0xffffff);
/** Lon dyal 7abba: t-sebb7at = mdehhba chwiya w m-dawya, daba = m-dawya bzaf, mazal = l-lon l-asli */
export const tone = (base: THREE.Color, j: number, state: "next" | "done" | "now", out: THREE.Color) => {
  out.copy(base).multiplyScalar(0.9 + ((j * 7919) % 13) / 60); // kol 7abba mkhtalfa b chwiya (tabi3i)
  if (state === "done") out.lerp(GOLD, 0.46);
  else if (state === "now") out.lerp(GOLD, 0.6).lerp(WHITE, 0.1).multiplyScalar(1.12);
  return out;
};
/** Chkel li 3endhom wjeh (kay-choufou l-camera): ma kay-dourouch 7awl l-khit */
const FACING: BeadKind[] = ["star", "hilal", "almas", "ward", "qubba", "qatra", "kawkab"];
export const isFacing = (k: BeadKind) => FACING.includes(k);

/* ==================== Chorraba (khyout) ==================== */
export const TASSEL_LEN = 2.7;
const tasselGeometry = (low: boolean) => {
  const N = low ? 26 : 54, S = low ? 7 : 10, pos: number[] = [], nor: number[] = [], u: number[] = [], sd: number[] = [], idx: number[] = [];
  for (let i = 0; i < N; i++) {
    const a = i * 2.399963, q = Math.sqrt((i + 0.5) / N), ox = Math.cos(a) * q, oz = Math.sin(a) * q, len = TASSEL_LEN * (0.93 + ((i * 37) % 11) / 90), w = low ? 0.036 : 0.026;
    for (let k = 0; k <= S; k++) {
      const f = k / S, sp = 0.13 + 0.17 * Math.sin(Math.min(1, f * 1.5) * Math.PI / 2) + 0.07 * f * f;
      const cx = f * len, cy = ox * sp, cz = oz * sp * (1 - 0.45 * f), b = pos.length / 3;
      for (let c = 0; c < 3; c++) {
        const t = (c / 3) * Math.PI * 2 + i, ny = Math.cos(t), nz = Math.sin(t);
        pos.push(cx, cy + ny * w, cz + nz * w); nor.push(0, ny * 0.6 + ox * 0.7, nz * 0.6 + oz * 0.7); u.push(f); sd.push((i * 0.618) % 1);
        if (k < S) { const d = (c + 1) % 3; idx.push(b + c, b + 3 + c, b + d, b + d, b + 3 + c, b + 3 + d); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(u, 1));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(sd, 1));
  g.setIndex(idx);
  return g;
};

const blobTexture = () => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.42, "rgba(255,255,255,0.72)"); q.addColorStop(0.75, "rgba(255,255,255,0.16)"); q.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

export interface MisbahaRig {
  group: THREE.Group;
  /** Blassat dyal l-7abba d daba (bach d-dow y-tbe3ha) */
  nowPos: THREE.Vector3;
  /** Lon dyal d-dayl dyal nour (thème) */
  setGlow: (hex: number) => void;
  setColor: (hex: string) => void;
  setSurface: (onGround: boolean, pose: string) => void;
  /** Kay-7ett kolchi f blasto (ghir ila l-khit wla l-phase t7errkou) */
  place: (strand: Strand, flow: Flow) => void;
  /** Chorraba: spring + riya7. Kol frame, khfif (2 uniforms) */
  sway: (dt: number, t: number, wind: number) => void;
  boost: (v: number) => void;
  dispose: () => void;
}

export const buildMisbaha = (kind: BeadKind, hex: string, { low, env }: { low: boolean; env: THREE.Texture | null }): MisbahaRig => {
  const group = new THREE.Group(), base = new THREE.Color(hex), tmp = new THREE.Color();
  const mat = beadMaterial(kind, env);
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
    const x = new THREE.InstancedMesh(g, m, n);
    x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; group.add(x);
    return x;
  };
  const beadGeo = beadGeometry(kind, low), sepGeo = separatorGeometry(low), imamGeo = imamGeometry(low);
  const beads = inst(beadGeo, mat, BEADS), seps = inst(sepGeo, mat, 2), imam = inst(imamGeo, mat, 1);
  const lift = beadGeo.boundingBox ? -beadGeo.boundingBox.min.z : 0.5;

  // Dell ta7t kol 7abba (quads m-dabbbin): draw call wa7ed, bla shadow map
  const blobTex = blobTexture(), quad = new THREE.PlaneGeometry(1, 1);
  const shMat = new THREE.MeshBasicMaterial({ map: blobTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.62, toneMapped: false });
  const shadows = inst(quad, shMat, SLOTS + 5);
  shadows.renderOrder = -1;

  // Dayl dyal nour mor l-7abba li kat-zle9 (draw call wa7ed, ghir mli chi 7abba f tri9)
  const TN = 5, TB = 4;
  const trMat = new THREE.MeshBasicMaterial({ map: blobTex, color: 0xffe299, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, toneMapped: false });
  const trail = inst(quad, trMat, TN * TB); trail.count = 0; trail.visible = false; trail.renderOrder = -1;

  // Khit: anbob m-tbe3 l-strand (l-vertices kay-t-beddlou f blasthom)
  const CN = low ? 90 : 150, CS = 5;
  const cPos = new Float32Array(CN * CS * 3), cNor = new Float32Array(CN * CS * 3), cIdx: number[] = [];
  for (let i = 0; i < CN; i++) for (let k = 0; k < CS; k++) {
    const a = i * CS + k, b = i * CS + ((k + 1) % CS), c = ((i + 1) % CN) * CS + k, d = ((i + 1) % CN) * CS + ((k + 1) % CS);
    cIdx.push(a, b, c, b, d, c);
  }
  const cordGeo = new THREE.BufferGeometry();
  cordGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3).setUsage(THREE.DynamicDrawUsage));
  cordGeo.setAttribute("normal", new THREE.BufferAttribute(cNor, 3).setUsage(THREE.DynamicDrawUsage));
  cordGeo.setIndex(cIdx);
  const silk = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1 });
  const cord = new THREE.Mesh(cordGeo, silk); cord.frustumCulled = false; group.add(cord);

  // Chorraba
  const tU = { bend: { value: 0 }, swing: { value: 0 }, time: { value: 0 } };
  const tMat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
  tMat.onBeforeCompile = (s) => {
    s.uniforms.uBend = tU.bend; s.uniforms.uSwing = tU.swing; s.uniforms.uTime = tU.time;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aU; attribute float aS; uniform float uBend, uSwing, uTime; varying float vU;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vU = aU + aS * 0.2;
        float an = uBend * aU + uSwing * aU * aU + sin(uTime * 1.3 + aS * 6.28) * 0.035 * aU + (aS - 0.5) * 0.16 * aU * aU;
        float R = transformed.x; float sn = sin(an), cs = cos(an);
        transformed.xy = vec2(R * (1.0 - an * an * 0.16) - transformed.y * sn, R * an * 0.5 + transformed.y * cs);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vU;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= 0.55 + 0.6 * vU;");
  };
  const tassel = new THREE.Mesh(tasselGeometry(low), tMat); tassel.frustumCulled = false; group.add(tassel);

  const paint = () => {
    // Khit w chorraba: lon dyal l-7abba, ghame9; ila l-7abba ghamqa bzaf wla bayda -> dheb / ghame9
    const hsl = { h: 0, s: 0, l: 0 }; base.getHSL(hsl);
    silk.color.setHSL(hsl.h, Math.min(0.8, hsl.s + 0.05), Math.min(0.42, Math.max(0.16, hsl.l * 0.8)));
    tMat.color.setHSL(hsl.h, Math.min(0.85, hsl.s + 0.1), Math.min(0.55, Math.max(0.24, hsl.l)));
  };
  // 3 alwan l kol 7abba (mazal / daba / dazt): l-lon kay-mchi m3a t-t9eddom dyal l-7abba
  const tones = Array.from({ length: BEADS }, () => [new THREE.Color(), new THREE.Color(), new THREE.Color()]);
  const mixed = new Float32Array(BEADS * 2).fill(-1);
  const paintBeads = () => {
    for (let j = 0; j < BEADS; j++) { tone(base, j, "next", tones[j][0]); tone(base, j, "now", tones[j][1]); tone(base, j, "done", tones[j][2]); beads.setColorAt(j, tones[j][0]); }
    mixed.fill(-1);
    for (let i = 0; i < 2; i++) seps.setColorAt(i, tmp.copy(base).lerp(WHITE, 0.12));
    imam.setColorAt(0, tmp.copy(base));
    for (const m of [beads, seps, imam]) m.instanceColor!.needsUpdate = true;
  };
  paint(); paintBeads();

  const o = new THREE.Object3D(), p: StrandPoint = { x: 0, y: 0, z: 0, tx: 1, ty: 0 }, nowPos = new THREE.Vector3();
  const spinOk = !isFacing(kind);
  let ground = true, hang = false, dirA = 0, dirV = 0, dirT = 0, swing = 0, swingV = 0, first = true, P = 0.5;
  const imamAt = new THREE.Vector3();
  const place = (st: Strand, flow: Flow) => {
    P = st.pitch; st.lift(flow);
    const z0 = lift * P, shx = (hang ? 0.42 : 0.2) * P, shy = (hang ? -0.62 : -0.26) * P;
    const shade = (i: number, x: number, y: number, z: number, s: number, ang: number, sy = s) => {
      s *= 1 + z * 0.5; sy *= 1 + z * 0.5;
      o.position.set(x + shx + z * 0.35, y + shy - z * 0.45, 0.012); o.rotation.set(0, 0, ang); o.scale.set(s, sy, 1); o.updateMatrix(); shadows.setMatrixAt(i, o.matrix);
    };
    const put = (m: THREE.InstancedMesh, i: number, slot: number, spin: number, zl: number) => {
      const s = st.along(slot, flow.p[slot]); st.at(s, p);
      const a = Math.atan2(p.ty, p.tx) - Math.PI / 2;
      o.position.set(p.x, p.y, zl + p.z); o.rotation.set(0, 0, a); if (spin) o.rotateY(spin + s * 1.1);
      o.scale.setScalar(P); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      shade(slot, p.x, p.y, p.z, P * 1.62, a);
      return a;
    };
    for (let j = 0; j < BEADS; j++) put(beads, j, slotOfBead(j), spinOk ? 0.6 + j * 2.4 : 0, z0);
    SEP_SLOTS.forEach((s, i) => put(seps, i, s, 0, z0));
    const a0 = put(imam, 0, 0, 0, z0);
    imamAt.set(p.x, p.y, z0 + p.z);
    // Chahid: l l-berra (m7tout) wla kay-tji l-ta7t (m3ell9)
    if (hang) { const dx = Math.cos(a0) * 0.55, dy = Math.sin(a0) * 0.55 - 1; dirT = Math.atan2(dy, dx); } else dirT = a0 - 0.88;
    if (first) { dirA = dirT; first = false; }
    st.at(st.along(flow.now, flow.p[flow.now]), p); nowPos.set(p.x, p.y, z0 + p.z);
    // Alwan + dayl
    let tinted = false, tn = 0;
    for (let j = 0; j < BEADS; j++) {
      const slot = slotOfBead(j), v = flow.p[slot], [now, done] = beadGlow(flow, slot);
      if (Math.abs(mixed[j * 2] - now) + Math.abs(mixed[j * 2 + 1] - done) > 0.004) {
        mixed[j * 2] = now; mixed[j * 2 + 1] = done; tinted = true;
        const [c0, c1, c2] = tones[j], k0 = Math.max(0, 1 - now - done);
        beads.setColorAt(j, tmp.setRGB(c0.r * k0 + c1.r * now + c2.r * done, c0.g * k0 + c1.g * now + c2.g * done, c0.b * k0 + c1.b * now + c2.b * done, THREE.LinearSRGBColorSpace));
      }
      if (v > 0.02 && v < 0.98 && !flow.turning && tn < TB * TN) for (let i = 1; i <= TN; i++) {
        const b = v - i * 0.085; if (b <= 0) break;
        const w = Math.sin(Math.PI * v) * (1 - i / (TN + 1));
        st.at(st.along(slot, b), p); o.position.set(p.x, p.y, z0 * 0.7 + p.z); o.rotation.set(0, 0, Math.atan2(p.ty, p.tx)); o.scale.set(P * (1 + 1.5 * w), P * (0.3 + 1.2 * w), 1); o.updateMatrix(); trail.setMatrixAt(tn++, o.matrix);
      }
    }
    if (tinted) beads.instanceColor!.needsUpdate = true;
    trail.count = tn; trail.visible = tn > 0; if (tn) trail.instanceMatrix.needsUpdate = true;
    for (const m of [beads, seps]) m.instanceMatrix.needsUpdate = true;
    // Khit
    const r = 0.085 * P;
    for (let i = 0; i < CN; i++) {
      st.at((i / CN) * st.length, p);
      for (let k = 0; k < CS; k++) {
        const t = (k / CS) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = (i * CS + k) * 3;
        cNor[q] = p.ty * c; cNor[q + 1] = -p.tx * c; cNor[q + 2] = s;
        cPos[q] = p.x + cNor[q] * r; cPos[q + 1] = p.y + cNor[q + 1] * r; cPos[q + 2] = z0 * 0.9 + p.z + s * r;
      }
    }
    cordGeo.attributes.position.needsUpdate = true; cordGeo.attributes.normal.needsUpdate = true;
  };
  const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
  const sway = (dt: number, t: number, wind: number) => {
    const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const e = wrap(dirT - dirA), acc = (hang ? 60 : 130) * e - (hang ? 5 : 15) * dirV;
      dirV += acc * h; dirA += dirV * h;
      swingV += (-46 * swing - 5.5 * swingV - acc * 0.16) * h; swing += swingV * h;
      swing = Math.max(-1.1, Math.min(1.1, swing));
    }
    o.position.copy(imamAt); o.rotation.set(0, 0, dirA); o.scale.setScalar(P); o.updateMatrix();
    imam.setMatrixAt(0, o.matrix); imam.instanceMatrix.needsUpdate = true;
    const c = Math.cos(dirA), s = Math.sin(dirA), l = (IMAM_LEN - 0.06) * P;
    tassel.position.set(imamAt.x + c * l, imamAt.y + s * l, imamAt.z); tassel.rotation.set(0, 0, dirA); tassel.scale.setScalar(P);
    tU.bend.value = hang ? wrap(-Math.PI / 2 - dirA) * 0.9 : -1.05; // m7tout: kay-tney m3a d-dayra
    tU.swing.value = swing + Math.sin(t * 0.9) * 0.05 * wind; tU.time.value = t * wind;
    if (ground) { // dell dyal chahid w chorraba (5 quads)
      const an = tU.bend.value + tU.swing.value;
      for (let i = 0; i < 5; i++) {
        const f = i < 2 ? 0 : (i - 1.6) / 3, d = i < 2 ? (0.8 + i * 1.15) * P : l + f * TASSEL_LEN * P, side = i < 2 ? 0 : f * f * an * 0.5 * TASSEL_LEN * P;
        o.position.set(imamAt.x + c * d - s * side + 0.18 * P, imamAt.y + s * d + c * side - 0.24 * P, 0.012);
        o.rotation.set(0, 0, dirA + (i < 2 ? 0 : an * f)); o.scale.set(P * 1.9, P * (i < 2 ? 1.3 : 1.35), 1); o.updateMatrix(); shadows.setMatrixAt(SLOTS + i, o.matrix);
      }
      shadows.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    group, nowPos, place, sway,
    setGlow: (h) => { trMat.color.setHex(h); },
    setColor: (h) => { base.set(h); paint(); paintBeads(); },
    setSurface: (g, pose) => { ground = g; hang = pose === "hang"; shadows.visible = g; shMat.opacity = hang ? 0.42 : 0.62; first = true; },
    boost: (v) => { mat.userData.boost.value = v; },
    dispose: () => {
      for (const m of [beads, seps, imam, shadows, trail]) m.dispose();
      for (const x of [beadGeo, sepGeo, imamGeo, quad, cordGeo, tassel.geometry, mat, shMat, trMat, silk, tMat, blobTex]) x.dispose();
      mat.map?.dispose();
    },
  };
};
export { separatorGeometry, imamGeometry };
