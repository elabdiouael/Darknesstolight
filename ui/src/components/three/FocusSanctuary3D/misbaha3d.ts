// Misbaha 3D (Sanctuaire): 33 7abba + 2 fwasel + chahid b sh-chrachef — 4 anwa3 (jawhar / kahraman / khachab / billawr).
// Perf: kolchi b InstancedMesh -> ~10 draw calls f blasst ~100 (9bel: kol 7abba = 3 meshes), nefs l-chkel.
//  - "done" (li t-sebb7ou, dhab) w "next" (jayin, l-lon dyal n-nou3): jouj InstancedMesh, kay-t-beddlou ghir mli l-3add kay-tbeddel
//  - l-7abba d daba: mesh bo7dha (kat-kber m3a l-pulse)
//  - l-lon kay-tbeddel f blasto (bla ma n-3awdou nbniw l-geometry) -> color picker sayel
import * as THREE from "three";
import { goldMaterial } from "@/lib/three/nour3d";
import type { BeadKind } from "@/lib/misbahaStyle";

export const BEADS = 33;
// Slots 3la d-dayra: 33 7abba + fasil ba3d 11 + fasil ba3d 22 + chahid = 36
export const SLOTS = 36;
export const STEP = (Math.PI * 2) / SLOTS;
export const RING_R = 3;
export const slotOf = (j: number) => j + (j >= 11 ? 1 : 0) + (j >= 22 ? 1 : 0);

const slotMatrix = (slot: number, out: THREE.Matrix4) => {
  const a = -Math.PI / 2 + slot * STEP;
  return out.makeRotationZ(a).setPosition(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
};
export const placeAt = (o: THREE.Object3D, slot: number) => {
  const a = -Math.PI / 2 + slot * STEP;
  o.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
  o.rotation.set(0, 0, a);
};

/** 3erou9 dyal l-khachab (grayscale, kay-t-dreb f l-lon) */
const woodTexture = () => {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#c8c8c8";
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 26; i++) {
    const y = (i / 26) * 128 + Math.sin(i * 7.3) * 3;
    g.strokeStyle = `rgba(40,30,20,${0.18 + ((i * 37) % 10) / 40})`;
    g.lineWidth = 0.8 + ((i * 13) % 5) * 0.45;
    g.beginPath();
    for (let x = 0; x <= 64; x += 4) g.lineTo(x, y + Math.sin(x * 0.19 + i) * 2.2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const beadGeometry = (kind: BeadKind, low: boolean): THREE.BufferGeometry => {
  switch (kind) {
    case "amber": return new THREE.SphereGeometry(0.2, low ? 16 : 24, low ? 12 : 18).scale(0.92, 1.32, 0.92); // zitouni, kay-l9aw
    case "wood": {
      // Barmil: jnab m-sta7in 3la l-khit, west m-nfou5
      const h = 0.2, r0 = 0.228, pts = [new THREE.Vector2(0, -h)];
      for (let i = 0; i <= 10; i++) { const y = -h + (2 * h * i) / 10, k = y / h; pts.push(new THREE.Vector2(r0 * (1 - 0.3 * k * k), y)); }
      pts.push(new THREE.Vector2(0, h));
      return new THREE.LatheGeometry(pts, low ? 14 : 22);
    }
    case "crystal": return new THREE.IcosahedronGeometry(0.235, 1).scale(1, 0.9, 1); // facettes (flatShading)
    default: return new THREE.SphereGeometry(0.235, low ? 16 : 26, low ? 12 : 20).scale(1, 0.84, 1);
  }
};

/** Materials dyal "next" (l-lon dyal l-user) — kay-t-beddel f blasto */
const paintNext = (m: THREE.MeshStandardMaterial, kind: BeadKind, col: THREE.Color) => {
  m.color.copy(col);
  if (kind === "amber") m.emissive.copy(col);
  else m.emissive.copy(col).multiplyScalar(kind === "wood" ? 0.15 : kind === "crystal" ? 0.35 : 0.32);
};

export interface MisbahaRig {
  group: THREE.Group;
  /** L-7abba d daba (f l-bab): scale kay-t-7ekkem fih l-boucle */
  now: THREE.Group;
  setCycle: (cyc: number) => void;
  setColor: (hex: string) => void;
  dispose: () => void;
}

export const buildMisbaha = (
  kind: BeadKind, hex: string,
  { low, matDone, matNow }: { low: boolean; matDone: THREE.Material; matNow: THREE.Material },
): MisbahaRig => {
  const group = new THREE.Group();
  const col = new THREE.Color(hex);
  const owned: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(x: T) => { owned.push(x); return x; };

  const map = kind === "wood" ? own(woodTexture()) : null;
  const matNext = own(new THREE.MeshStandardMaterial({
    metalness: kind === "gem" ? 0.55 : kind === "crystal" ? 0.35 : 0.05,
    roughness: kind === "gem" ? 0.16 : kind === "amber" ? 0.28 : kind === "wood" ? 0.62 : 0.03,
    emissiveIntensity: kind === "amber" ? 0.42 : kind === "wood" ? 0.5 : kind === "crystal" ? 0.55 : 0.65,
    envMapIntensity: kind === "crystal" ? 2.4 : kind === "amber" ? 1.2 : 1,
    flatShading: kind === "crystal",
    map,
  }));
  paintNext(matNext, kind, col);

  const beadGeo = own(beadGeometry(kind, low));
  const mk = (mat: THREE.Material) => {
    const m = new THREE.InstancedMesh(beadGeo, mat, BEADS);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; // l-instances 3la d-dayra (bounding sphere dyal l-geometry f l-west)
    group.add(m);
    return m;
  };
  const done = mk(matDone);
  const next = mk(matNext);

  // Ghoti9at (jawhar: dhab · khachab: 7l9at nou7as) — static, kolhom; li dyal l-7abba d daba kay-tkhbbaw f l-7abba l-kbira
  const brass = own(new THREE.MeshStandardMaterial({ color: 0xb8893a, metalness: 0.9, roughness: 0.3, emissive: 0x2a1a04, emissiveIntensity: 0.6 }));
  const capMat = own(kind === "wood" ? brass : goldMaterial());
  const capGeo = low || kind === "amber" || kind === "crystal" ? null
    : own(kind === "wood" ? new THREE.CylinderGeometry(0.105, 0.105, 0.035, 16) : new THREE.CylinderGeometry(0.07, 0.13, 0.05, 12));
  const capY = kind === "wood" ? 0.215 : 0.2;
  const now = new THREE.Group();
  now.add(new THREE.Mesh(beadGeo, matNow));
  if (capGeo) {
    const caps = new THREE.InstancedMesh(capGeo, capMat, BEADS * 2);
    caps.frustumCulled = false;
    const m = new THREE.Matrix4(), l = new THREE.Matrix4();
    for (let j = 0; j < BEADS; j++) {
      slotMatrix(slotOf(j), m);
      caps.setMatrixAt(j * 2, l.makeTranslation(0, capY, 0).premultiply(m));
      caps.setMatrixAt(j * 2 + 1, l.makeRotationZ(Math.PI).setPosition(0, -capY, 0).premultiply(m));
    }
    group.add(caps);
    const c1 = new THREE.Mesh(capGeo, capMat); c1.position.y = capY;
    const c2 = new THREE.Mesh(capGeo, capMat); c2.position.y = -capY; c2.rotation.z = Math.PI;
    now.add(c1, c2);
  }
  group.add(now);

  // Fwasel (ba3d 11 w 22)
  const sepMat = own(kind === "wood" ? brass.clone()
    : kind === "amber" ? (() => { const g = goldMaterial(); g.emissive = new THREE.Color(0x5a3c06); g.emissiveIntensity = 0.8; return g; })()
    : kind === "crystal" ? new THREE.MeshStandardMaterial({ color: 0xe8f0ff, metalness: 0.9, roughness: 0.05, emissive: 0x6f86b0, emissiveIntensity: 0.6 })
    : new THREE.MeshStandardMaterial({ color: 0x9efcf0, metalness: 0.9, roughness: 0.12, emissive: 0x1e8779, emissiveIntensity: 1.2 }));
  const sepGeo = own(kind === "wood" ? new THREE.CylinderGeometry(0.2, 0.2, 0.1, 24) : new THREE.OctahedronGeometry(0.22, 0).scale(0.8, 1.5, 0.8));
  for (const s of [11, 23]) { const m = new THREE.Mesh(sepGeo, sepMat); placeAt(m, s); group.add(m); }

  // Chahid (l-imam) + sh-chrachef: kay-khrej l-berra mn d-dayra
  const imam = new THREE.Group();
  placeAt(imam, 35);
  const imamGeo = own(new THREE.CylinderGeometry(0.16, 0.2, 0.62, 16));
  const imamBody = new THREE.Mesh(imamGeo, kind === "wood" ? brass : capMat);
  imamBody.rotation.z = -Math.PI / 2; imamBody.position.x = 0.38;
  const tipGeo = own(new THREE.ConeGeometry(0.17, 0.32, 16));
  const imamTip = new THREE.Mesh(tipGeo, sepMat);
  imamTip.rotation.z = -Math.PI / 2; imamTip.position.x = 0.85;
  const tasselGeo = own(new THREE.ConeGeometry(0.2, 0.9, 18, 1, true));
  const tasselMat = own(new THREE.MeshStandardMaterial({ metalness: 0.3, roughness: 0.55, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  const paintTassel = (c: THREE.Color) => {
    tasselMat.color.copy(c).lerp(new THREE.Color(0xffffff), 0.12);
    tasselMat.emissive.copy(c).multiplyScalar(0.35);
  };
  paintTassel(col);
  const tassel = new THREE.Mesh(tasselGeo, tasselMat);
  tassel.rotation.z = Math.PI / 2; tassel.position.x = 1.42;
  imam.add(imamBody, imamTip, tassel);
  group.add(imam);

  const tmp = new THREE.Matrix4();
  const setCycle = (cyc: number) => {
    let nd = 0, nn = 0;
    for (let j = 0; j < BEADS; j++) {
      slotMatrix(slotOf(j), tmp);
      if (j < cyc) done.setMatrixAt(nd++, tmp);
      else if (j > cyc) next.setMatrixAt(nn++, tmp);
    }
    done.count = nd; next.count = nn;
    done.visible = nd > 0; next.visible = nn > 0;
    done.instanceMatrix.needsUpdate = true;
    next.instanceMatrix.needsUpdate = true;
    placeAt(now, slotOf(cyc));
  };

  const setColor = (h: string) => {
    col.set(h);
    paintNext(matNext, kind, col);
    paintTassel(col);
  };

  const dispose = () => {
    group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); });
    owned.forEach((x) => x.dispose());
  };

  return { group, now, setCycle, setColor, dispose };
};
