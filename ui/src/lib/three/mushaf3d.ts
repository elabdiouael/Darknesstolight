"use client";
// Mushaf 3D (three.js): ghlaf d l-jeld m-dehheb fo9 rehal d l-khcheb, kay-t-7ell mn l-imin (b7al kol mushaf), wra9ou kay-t9elleb,
// w s-sfa7i dyalo homa s-sfa7i l-7a9i9iya fin wselti. Hna ghir l-mechhed: l-data w l-UI f KhatmaStage.
//   s-sef7a l-fardiya (r) f l-imin, r+1 f l-iser. Tekhanet kol jiha = ch7al 9riti / ch7al b9a.
import * as THREE from "three";
import { applyStudioEnvironment, createGlowTexture, createRubElHizbGeometry, disposeScene } from "./nour3d";
import { createFrameGovernor, fullDpr } from "./frameGovernor";
import { dense, nap } from "./nap";

const W = 1, H = 1.42, T = 0.17, C = 0.02, A = 0.36; // sef7a, tekhana, ghlaf, l-mil dyal kol jiha (rehal)
const NU = 22;
/** L-wer9a ma kat-3kesch d-dow kaml: bla hadi ACES kay-7re9ha l l-byed */
const PAPER = 0xd9cfb8;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export interface MushafOptions {
  colors: { from: string; to: string; accent: string };
  /** 0..1: ch7al t9ra mn l-mushaf */
  read: number;
  /** S-sef7a fin wselti */
  page: number;
  lastPage: number;
  paint: (page: number) => Promise<HTMLCanvasElement>;
  high: boolean;
  onPage: (right: number) => void;
}
export type MushafScene = ReturnType<typeof createMushafScene>;

/** L-fo9 dyal l-wra9: kay-tla3 dghya mn l-west w mn ba3d mstwi b l-kherr */
const topAt = (u: number, t: number) => C + t * (1 - Math.exp(-u * 9)) + 0.034 * Math.sin(Math.PI * Math.pow(u, 0.72));

const strip = (cols: number, at: (i: number, row: 0 | 1) => [number, number, number], uv: (i: number, row: 0 | 1) => [number, number]) => {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  for (let i = 0; i <= cols; i++) for (const r of [0, 1] as const) { pos.push(...at(i, r)); uvs.push(...uv(i, r)); }
  for (let i = 0; i < cols; i++) { const a = i * 2; idx.push(a, a + 3, a + 1, a, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number, k = 0.765) => {
  c.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath();
};

/** N-naqch d l-ghlaf: `ink` = lon d d-dhab (map) wla byed (metalness) */
const drawCover = (c: CanvasRenderingContext2D, w: number, h: number, ink: string, ground: string | null) => {
  if (ground) { const g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, h * 0.62); g.addColorStop(0, ground); g.addColorStop(1, "#04150f"); c.fillStyle = g; } else c.fillStyle = "#000";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = ink; c.fillStyle = ink; c.lineJoin = "round";
  const box = (d: number, lw: number) => { c.lineWidth = lw; c.strokeRect(d, d, w - 2 * d, h - 2 * d); };
  box(20, 7); box(33, 2); box(74, 2); box(83, 5);
  // Zenjir d n-njoum bin l-khtout
  const n = 9, m = 13, d = 53.5;
  for (let i = 0; i <= n; i++) for (const y of [d, h - d]) { star(c, mix(d, w - d, i / n), y, 15); c.lineWidth = 2.6; c.stroke(); star(c, mix(d, w - d, i / n), y, 6); c.fill(); }
  for (let i = 1; i < m; i++) for (const x of [d, w - d]) { star(c, x, mix(d, h - d, i / m), 15); c.lineWidth = 2.6; c.stroke(); star(c, x, mix(d, h - d, i / m), 6); c.fill(); }
  // Rbe3 d chemsa f kol 9ent
  c.save(); c.beginPath(); c.rect(86, 86, w - 172, h - 172); c.clip();
  for (const x of [86, w - 86]) for (const y of [86, h - 86]) for (const [r, lw] of [[132, 5], [116, 2], [74, 4], [40, 3]]) { star(c, x, y, r, 0.82); c.lineWidth = lw; c.stroke(); }
  c.restore();
  // Chemsa f l-west
  const x = w / 2, y = h / 2;
  for (const [r, lw, k] of [[196, 6, 0.86], [182, 2, 0.86], [150, 4, 0.765]]) { star(c, x, y, r, k); c.lineWidth = lw; c.stroke(); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; star(c, x + Math.cos(a) * 163, y + Math.sin(a) * 163, 7); c.fill(); }
  for (const s of [-1, 1]) { star(c, x, y + s * 246, 30); c.lineWidth = 4; c.stroke(); star(c, x, y + s * 246, 13); c.fill(); }
  c.textAlign = "center"; c.direction = "rtl";
  c.font = '700 84px "Amiri", serif'; c.fillText("القرآن", x, y + 4);
  c.font = '700 62px "Amiri", serif'; c.fillText("الكريم", x, y + 78);
};

const woodTex = () => canvasTex(512, 512, (c) => {
  c.fillStyle = "#4a2611"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 150; i++) {
    const y = (i * 97) % 512, a = 0.05 + ((i * 37) % 10) / 60;
    c.strokeStyle = i % 3 ? `rgba(44, 20, 6, ${a})` : `rgba(150, 88, 40, ${a})`; c.lineWidth = 1 + (i % 4);
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(160, y + ((i * 13) % 26) - 13, 340, y - ((i * 7) % 22) + 11, 512, y); c.stroke();
  }
  c.strokeStyle = "rgba(30, 12, 3, 0.75)"; c.lineWidth = 5;
  for (let x = 128; x < 512; x += 256) for (let y = 128; y < 512; y += 256) { for (const q of [122, 104, 52]) { star(c, x, y, q); c.stroke(); } }
});

export const createMushafScene = (canvas: HTMLCanvasElement, opt: MushafOptions) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !dense(), alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // getShaderInfoLog kay-w9ef l-page 7ta y-sali l-GPU
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), env = applyStudioEnvironment(renderer, scene);
  scene.environmentIntensity = 0.34;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const sun = new THREE.DirectionalLight(0xffe3b4, 2.35);
  sun.position.set(-1.5, 3.4, 0.5); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(opt.high ? 2048 : 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 7 });
  const fill = new THREE.DirectionalLight(0x9fd8c4, 0.5); fill.position.set(2, 1.5, 2.5);
  const lamp = new THREE.PointLight(0xffc978, 0, 4, 1.6); lamp.position.set(0, 0.85, -0.3);
  scene.add(sun, lamp); if (opt.high) scene.add(fill); // tilifoun: daw wa7ed na9es f kol pixel

  const world = new THREE.Group(), book = new THREE.Group();
  scene.add(world); world.add(book);

  /* ---- Rehal + najma li t7tou ---- */
  const wood = woodTex(); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(1.36, 1.36); wood.anisotropy = aniso;
  const board = new THREE.Shape();
  const D = 0.735, UP = 1.1, DN = -0.98;
  board.moveTo(UP - 0.1, -D); board.quadraticCurveTo(UP, -D, UP, -D + 0.12);
  for (let i = 0; i < 5; i++) { const a = -D + 0.12 + (i * (2 * D - 0.24)) / 5, b = a + (2 * D - 0.24) / 5; board.quadraticCurveTo(UP + 0.055, (a + b) / 2, UP, b); }
  board.quadraticCurveTo(UP, D, UP - 0.1, D);
  board.lineTo(DN, D); board.lineTo(DN, 0.47);
  board.bezierCurveTo(DN + 0.3, 0.45, DN + 0.36, 0.2, DN + 0.56, 0); board.bezierCurveTo(DN + 0.36, -0.2, DN + 0.3, -0.45, DN, -0.47);
  board.lineTo(DN, -D); board.closePath();
  const boardGeo = new THREE.ExtrudeGeometry(board, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 12 });
  boardGeo.rotateX(Math.PI / 2); // t-toul dyalha 3la x, l-3erd 3la z, l-fo9 f y = 0
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5, ...(opt.high ? { bumpMap: wood, bumpScale: 1.4 } : {}) });
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(boardGeo, woodMat);
    m.rotation.set(0, s > 0 ? 0 : Math.PI, A); m.position.y = -0.014;
    m.castShadow = m.receiveShadow = true;
    world.add(m);
  }
  const floorY = DN * Math.sin(-A) * -1 - 0.075;
  const glaze = new THREE.MeshStandardMaterial({ color: new THREE.Color(opt.colors.from).lerp(new THREE.Color("#02100c"), 0.62), roughness: 0.5, metalness: 0.1 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9ae4a, metalness: 1, roughness: 0.3, emissive: 0x2a1c02, emissiveIntensity: 0.5 });
  const slab = (r: number, d: number, y: number, mat: THREE.Material) => {
    const g = createRubElHizbGeometry(r, r * 0.765, 0, d); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 8);
    const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; world.add(m);
  };
  slab(1.3, 0.05, floorY - 0.045, glaze); slab(1.33, 0.02, floorY - 0.1, gold); slab(1.44, 0.05, floorY - 0.16, glaze); slab(1.47, 0.02, floorY - 0.21, gold);

  /* ---- Jouj nsas dyal l-ktab ---- */
  const goldInk = "#e9c25e", cw = 640, ch = 900;
  const coverMap = canvasTex(cw, ch, (c) => drawCover(c, cw, ch, goldInk, opt.colors.to)), coverMetal = canvasTex(cw, ch, (c) => drawCover(c, cw, ch, "#0f0", null), false);
  // Kanal l-khder = roughness, l-zre9 = metalness: 7na bghina l-3eks f l-khder -> kan-khddmou bump + metalness mn nefs t-teswira
  coverMap.anisotropy = coverMetal.anisotropy = aniso;
  const leather = new THREE.MeshStandardMaterial({ color: new THREE.Color(opt.colors.from).multiplyScalar(0.9), roughness: 0.55 });
  const faceMat = new THREE.MeshStandardMaterial({ map: coverMap, roughness: 0.46, ...(opt.high ? { bumpMap: coverMetal, bumpScale: 2.2 } : {}), side: THREE.DoubleSide });
  faceMat.onBeforeCompile = (s) => {
    s.uniforms.uGilt = { value: coverMetal };
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uGilt;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nfloat gilt = texture2D(uGilt, vMapUv).g; metalnessFactor = gilt * 0.92; roughnessFactor = mix(roughnessFactor, 0.28, gilt);");
  };
  const edgeTex = canvasTex(8, 64, (c) => { for (let y = 0; y < 64; y++) { c.fillStyle = y % 3 === 0 ? "#a9843a" : y % 2 ? "#f0d999" : "#dcbc70"; c.fillRect(0, y, 8, 1); } });
  const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide });
  // L-ktaba na9iya: mipmap a7sen b nos daraja (bla-ha l-7orouf kay-t-ghebbchou f mushaf sghir)
  const crisp = <M extends THREE.Material>(m: M): M => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace("texture2D( map, vMapUv )", "texture2D( map, vMapUv, -0.6 )")); }; return m; };
  const pageMat = () => crisp(new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.94, side: THREE.DoubleSide, envMapIntensity: 0.6 }));

  const tR = mix(0.022, T - 0.022, clamp(opt.read)), tL = T - tR;
  const half = (s: 1 | -1, t: number) => {
    const g = new THREE.Group(), mat = pageMat();
    const top = new THREE.Mesh(strip(NU, (i, r) => [s * (i / NU) * W, topAt(i / NU, t), (r ? 1 : -1) * H / 2], (i, r) => [s > 0 ? i / NU : 1 - i / NU, r ? 0 : 1]), mat);
    const edgeH = topAt(1, t) - C;
    const parts = [strip(1, (i, r) => [s * (W + (r ? 0.008 : 0)), r ? C : topAt(1, t), (i ? 1 : -1) * H / 2], (i, r) => [i, r ? 0 : edgeH * 12])];
    for (const z of [-1, 1]) parts.push(strip(NU, (i, r) => [s * (i / NU) * W, r ? C : topAt(i / NU, t), z * H / 2], (i, r) => [i / NU, r ? 0 : (topAt(i / NU, t) - C) * 12]));
    for (const p of parts) { const m = new THREE.Mesh(p, edgeMat); m.castShadow = m.receiveShadow = true; g.add(m); }
    const lid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.045, C, H + 0.075), leather); lid.position.set(s * (W + 0.045) / 2, C / 2, 0);
    const face = new THREE.Mesh(strip(1, (i, r) => [s * i * (W + 0.045), -0.0012, (r ? 1 : -1) * (H + 0.075) / 2], (i, r) => [s > 0 ? 1 - i : i, r ? 0 : 1]), faceMat);
    top.castShadow = top.receiveShadow = lid.castShadow = face.receiveShadow = true;
    g.add(top, lid, face); book.add(g);
    return { g, mat, top };
  };
  edgeTex.wrapT = THREE.RepeatWrapping;
  const L = half(-1, tL), R = half(1, tR);
  L.g.rotation.z = -A;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(1, C, H + 0.075), leather); spine.castShadow = true; book.add(spine);

  /* ---- Cherit (marque-page): nefs lon dyal l-khatma, tay7 mn t7t ---- */
  const ribbonPts = 30;
  const ribbon = new THREE.Mesh(strip(ribbonPts, (i, r) => {
    const k = i / ribbonPts, z = -H / 2 + k * (H + 0.34), over = Math.max(0, z - H / 2), x = 0.014 + (r ? 0.034 : 0) + over * 0.35;
    return [x, topAt(x, tR) + 0.006 - over * over * 1.9 - over * 0.32, Math.min(z, H / 2 + 0.012 + over * 0.5)];
  }, (i, r) => [r, i / ribbonPts]), new THREE.MeshStandardMaterial({ color: opt.colors.accent, roughness: 0.42, side: THREE.DoubleSide }));
  ribbon.castShadow = true; R.g.add(ribbon);

  /* ---- Wra9 rte7 ---- */
  const rest = (u: number, right: boolean): [number, number] => {
    const y = topAt(u, right ? tR : tL) + 0.004;
    return [(right ? 1 : -1) * (u * Math.cos(A) - y * Math.sin(A)), u * Math.sin(A) + y * Math.cos(A)];
  };
  const makeLeaf = (front: THREE.Material, back: THREE.Material) => {
    const N = 16;
    const gF = strip(N, () => [0, 0, 0], (i, r) => [1 - i / N, r ? 0 : 1]), gB = new THREE.BufferGeometry();
    const uvB = (gF.getAttribute("uv").array as Float32Array).slice();
    for (let i = 0; i < uvB.length; i += 2) uvB[i] = 1 - uvB[i];
    const pos = gF.getAttribute("position") as THREE.BufferAttribute, nor = gF.getAttribute("normal") as THREE.BufferAttribute;
    pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
    gB.setAttribute("position", pos); gB.setAttribute("normal", nor); gB.setAttribute("uv", new THREE.BufferAttribute(uvB, 2)); gB.setIndex(gF.getIndex());
    const a = new THREE.Mesh(gF, front), b = new THREE.Mesh(gB, back), g = new THREE.Group();
    a.frustumCulled = b.frustumCulled = false; a.castShadow = true; a.receiveShadow = b.receiveShadow = true;
    g.add(a, b); g.visible = false; book.add(g);
    /** f: 0 = na3sa f l-iser, 1 = na3sa f l-imin. bend: ch7al r-ras kay-t2ekhkher */
    const pose = (f: number, bend = 1, lift = 0) => {
      const w = ease(f / 0.22) * (1 - ease((f - 0.78) / 0.22)), phi = mix(Math.PI - A, A, f), b1 = Math.sin(Math.PI * f) * 1.15 * bend;
      let x = 0, y = C + 0.02, px = 0, py = 0;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        if (i) { const an = phi + b1 * (u - 0.32); x += (Math.cos(an) * W) / N; y += (Math.sin(an) * W) / N; }
        const [rx, ry] = rest(u, f >= 0.5), X = mix(rx, x, w), Y = mix(ry, y, w) + lift;
        pos.setXYZ(i * 2, X, Y, -H / 2 + 0.004); pos.setXYZ(i * 2 + 1, X, Y, H / 2 - 0.004);
        if (i) { // normale = 3amoudi 3la l-qet3a (l-fo9 mli l-wer9a f l-iser)
          let nx = Y - py, ny = px - X; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          for (const k of i === 1 ? [0, 1, 2, 3] : [i * 2, i * 2 + 1]) nor.setXYZ(k, nx, ny, 0);
        }
        px = X; py = Y;
      }
      pos.needsUpdate = nor.needsUpdate = true;
    };
    return { g, pose };
  };
  const blank = canvasTex(256, 364, (c) => {
    c.fillStyle = "#f3e6c4"; c.fillRect(0, 0, 256, 364);
    c.strokeStyle = "#0d5a3e"; c.lineWidth = 5; c.strokeRect(18, 28, 220, 308); c.strokeStyle = "#c79f3d"; c.lineWidth = 1.5; c.strokeRect(25, 35, 206, 294);
  });
  const sided = (side: THREE.Side, map: THREE.Texture | null) => crisp(new THREE.MeshStandardMaterial({ map, color: PAPER, roughness: 0.94, side, envMapIntensity: 0.6 }));
  const blankF = sided(THREE.FrontSide, blank), blankB = sided(THREE.BackSide, blank);
  const riffle = Array.from({ length: opt.high ? 9 : 7 }, () => makeLeaf(blankF, blankB));
  const turnF = sided(THREE.FrontSide, blank), turnB = sided(THREE.BackSide, blank), leaf = makeLeaf(turnF, turnB);

  /* ---- Nour: halo + ghbar d dhab ---- */
  const glowTex = createGlowTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffcf7a, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(2.9, 2, 1); halo.position.set(0, 0.35, -0.2); halo.renderOrder = -1; scene.add(halo);
  const N_DUST = opt.high ? 60 : 34, dp = new Float32Array(N_DUST * 3), seed = Array.from({ length: N_DUST }, (_, i) => [Math.sin(i * 12.9) * 0.5 + 0.5, Math.sin(i * 78.2) * 0.5 + 0.5, Math.sin(i * 37.7) * 0.5 + 0.5]);
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dustMat = new THREE.PointsMaterial({ map: glowTex, color: 0xffdc94, size: 0.045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);

  /* ---- S-sfa7i ---- */
  let gone = false;
  const pages = new Map<number, THREE.Texture>(), asked = new Set<number>();
  const maxR = opt.lastPage % 2 ? opt.lastPage : opt.lastPage - 1;
  let r0 = Math.min(maxR, opt.page % 2 ? opt.page : opt.page - 1), opened = false;
  let turn: { dir: 1 | -1; f: number; v: number; held: boolean; goal: number } | null = null;
  const tex = (p: number) => pages.get(p) ?? blank;
  const dress = () => {
    const back = turn?.dir === -1, fwd = turn?.dir === 1;
    R.mat.map = tex(back ? r0 - 2 : r0); L.mat.map = tex(fwd ? r0 + 3 : r0 + 1);
    turnF.map = tex(back ? r0 - 1 : r0 + 1); turnB.map = tex(back ? r0 : r0 + 2);
    dirty = true;
  };
  const want = async (list: number[]) => {
    for (const p of list) {
      if (gone || p < 1 || p > opt.lastPage || asked.has(p)) continue;
      asked.add(p);
      try {
        const cv = await opt.paint(p), t = new THREE.CanvasTexture(cv);
        if (gone) { t.dispose(); return; }
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
        renderer.initTexture(t); pages.set(p, t); dress();
        cv.width = cv.height = 0; // s-sef7a rah f l-GPU: n-7erro mémoire dyal l-canvas (iPhone)
      } catch { asked.delete(p); }
      await new Promise((ok) => setTimeout(ok, 60)); // sef7a f kol merra: ma n-ghel9ouch l-frame
    }
    for (const [p, t] of pages) if (p < r0 - 2 || p > r0 + 3) { t.dispose(); pages.delete(p); asked.delete(p); }
  };
  const around = () => want([r0, r0 + 1, r0 + 2, r0 + 3, r0 - 1, r0 - 2]);

  /* ---- 7araka ---- */
  let dirty = true, o = 0, goal = 0, w = 1, h = 1, t = 0, tx = 0, ty = 0, gx = 0, gy = 0, raf = 0, on = false, idle = 0;
  const place = () => {
    const open = ease(o / 0.62), th = mix(Math.PI - A, A, open), full = 2 * C + T, lift = mix(full, 0.03, open);
    R.g.rotation.z = th; R.g.position.set(Math.sin(A) * lift, Math.cos(A) * lift, 0);
    if (open > 0.98) R.g.position.multiplyScalar(0.2);
    spine.scale.x = lift + C; spine.position.set(Math.sin(A) * lift * 0.5 + 0.004, Math.cos(A) * lift * 0.5, 0); spine.rotation.z = Math.PI / 2 - A;
    spine.visible = open < 0.98;
    const c = 1 - ease((o - 0.06) / 0.5);
    book.rotation.z = A * c; book.position.set(0.5 * c, 0.5 * Math.tan(A) * c + 0.004, 0);
    riffle.forEach((l, i) => {
      const f = ease((o - 0.3 - i * 0.036) / 0.36);
      l.g.visible = f > 0.001 && f < 0.999;
      if (l.g.visible) l.pose(f, 0.75 + (i % 3) * 0.2, i * 0.0006);
    });
    leaf.g.visible = !!turn;
    if (turn) leaf.pose(clamp(turn.f, 0.004, 0.996), 1, 0.002);
    renderer.shadowMap.needsUpdate = true;
  };
  const shot = () => {
    const k = ease(o), e = mix(0.86, 1.0, k) + ty * 0.07, yaw = mix(-0.34, 0, ease(o / 0.8)) + tx * 0.13 + Math.sin(t * 0.42) * 0.022;
    const vf = Math.tan((cam.fov * Math.PI) / 360), spanW = mix(2.35, 2.06, k), spanH = mix(1.95, 1.86, k);
    const d = Math.max(spanW / 2 / (vf * cam.aspect), spanH / 2 / vf) + 0.45 + 0.55 * Math.sin(Math.PI * clamp((o - 0.1) / 0.8));
    const ay = mix(0.02, 0.1, k);
    cam.position.set(Math.sin(yaw) * Math.cos(e) * d, ay + Math.sin(e) * d, Math.cos(yaw) * Math.cos(e) * d); cam.lookAt(0, ay, 0.04);
  };
  const frame = (dt: number) => {
    t += dt;
    const k = 1 - Math.exp(-dt * 7.5);
    if (Math.abs(goal - o) > 0.0004) { o += (goal - o) * k; dirty = true; } else if (o !== goal) { o = goal; dirty = true; }
    tx += (gx - tx) * k; ty += (gy - ty) * k;
    if (turn && !turn.held) {
      turn.v += ((turn.goal - turn.f) * 46 - turn.v * 11) * dt; turn.f += turn.v * dt; dirty = true;
      if (Math.abs(turn.goal - turn.f) < 0.004 && Math.abs(turn.v) < 0.05) {
        const kept = turn.goal === (turn.dir > 0 ? 1 : 0), dir = turn.dir;
        turn = null;
        if (kept) { r0 += dir * 2; opt.onPage(r0); void around(); }
        dress();
      }
    }
    if (o === goal && o > 0.9 && !opened) { opened = true; void around(); } // s-sfa7i l-okhrin: ba3d ma l-7alla tsali
    const beam = Math.sin(Math.PI * clamp((o - 0.12) / 0.7));
    halo.material.opacity = 0.1 + 0.16 * ease(o) + 0.5 * beam; lamp.intensity = 0.5 * ease(o) + 3.2 * beam;
    dustMat.opacity = 0.15 + 0.7 * ease(o * 1.4);
    for (let i = 0; i < N_DUST; i++) {
      const [a, b, c] = seed[i], y = (b + t * (0.03 + c * 0.05)) % 1;
      dp[i * 3] = (a - 0.5) * 2.4 + Math.sin(t * 0.5 + i) * 0.06; dp[i * 3 + 1] = y * 1.7 - 0.1; dp[i * 3 + 2] = (c - 0.5) * 1.5;
    }
    dustGeo.attributes.position.needsUpdate = true;
    if (dirty) { dirty = false; place(); }
    shot(); renderer.render(scene, cam);
  };

  const touch = window.matchMedia("(pointer: coarse)").matches, dprMax = fullDpr(w, h, touch ? 3.4e6 : 4.8e6, opt.high && !touch ? 2 : 0);
  let must = false;
  const size = (dpr: number) => { renderer.setPixelRatio(dpr); if (!surface.slept()) renderer.setSize(w, h, false); };
  // Mkhebbi (mor ma tban): l-canvas kay-rejje3 l-mémoire dyalo, w kay-rje3 m-rsoum 9bel ma y-ban
  const surface = nap(() => renderer.setSize(1, 1, false), () => { renderer.setSize(w, h, false); if (!gone) frame(0); }, 900);
  const gov = createFrameGovernor({ maxFps: 60, dprMax, dprMin: Math.min(1, dprMax), setDpr: (x) => { must = true; size(x); }, start: Math.min(dprMax, touch ? 1.75 : window.devicePixelRatio || 1), memoKey: "ltd.dpr.mushaf" });
  // F west s-scroll d la page, mushaf hani = 0 rsem (l-GPU l s-scroll). L-7alla mrbouta b s-scroll kat-koun `busy`.
  let scrolled = -1e9, was = 0;
  const onScroll = () => { scrolled = performance.now(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const slow = now - was; was = now;
    idle += gov.tick(now);
    if (idle <= 0) return;
    const busy = dirty || !!turn || Math.abs(goal - o) > 0.0004 || Math.abs(gx - tx) + Math.abs(gy - ty) > 0.01;
    // Scroll f jihaz d3if: s-sora n-na9iya kat-b9a kima hiya, l-7araka kat-kemmel mor s-scroll
    const rolling = now - scrolled < 140 + slow, wait = rolling && !gov.able && Math.abs(goal - o) < 0.01;
    gov.rest(!busy || wait, now, rolling);
    if (!must && (wait || (!busy && (idle < gov.pause * 0.9 || rolling)))) return; // hani: 30 fps kafyin
    must = false;
    const dt = Math.min(0.05, idle); idle = 0; frame(dt);
  };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; if (on && !document.hidden && !gone) { gov.reset(); raf = requestAnimationFrame(loop); } };
  document.addEventListener("visibilitychange", sync);
  // Context rje3 (iOS): s-sfa7i khass-hom y-t-rasmo men jdid
  const again = () => { pages.forEach((x) => x.dispose()); pages.clear(); asked.clear(); renderer.shadowMap.needsUpdate = true; dress(); void around(); };
  canvas.addEventListener("webglcontextrestored", again);
  dress();
  void want([r0, r0 + 1]);

  // Skhoun: l-7alla kat-t-rsem mra f s-sekta (canvas mazal mkhebbi) -> l-GPU kay-wejjed ga3 les pipelines daba, machi f west s-scroll.
  // Frame b frame (setTimeout binathom): l-page ma kat-w9ef-ch merra wa7da.
  let warm = false;
  const heat = async () => {
    for (const v of [0.35, 0.55, 0.8]) {
      await new Promise((ok) => setTimeout(ok, 30));
      if (gone) return;
      const keep = o; o = v; place();
      leaf.pose(0.4); leaf.g.visible = true;
      halo.material.opacity = dustMat.opacity = 0.3; lamp.intensity = 1;
      shot(); renderer.render(scene, cam);
      o = keep; dirty = true;
    }
  };

  return {
    resize: (nw: number, nh: number) => { if (!nw || !nh) return; w = nw; h = nh; cam.aspect = w / h; cam.updateProjectionMatrix(); size(gov.dpr); must = true; if (warm && !raf) frame(0); },
    /** Shaders + textures wajdin (canvas mazal mkhebbi) */
    warm: async () => { warm = true; await heat(); if (!gone && !raf) frame(0); },
    run: (v: boolean) => { if (on !== v) { on = v; if (v) surface.show(); else surface.hide(); sync(); } },
    open: (v: number, snap = false) => { goal = clamp(v); if (snap) o = goal; dirty = dirty || snap; },
    tilt: (x: number, y: number) => { gx = x; gy = y; },
    /** Sba3 / souris: dx b nisba l l-3erd dyal canvas (+ = l l-imin = s-sef7a li jaya) */
    drag: (dx: number) => {
      if (o < 0.9) return false;
      if (!turn) {
        const dir = dx > 0 ? 1 : -1;
        if ((dir > 0 && r0 + 2 > maxR) || (dir < 0 && r0 <= 1)) return false;
        turn = { dir, f: dir > 0 ? 0 : 1, v: 0, held: true, goal: 0 }; dress();
      }
      turn.held = true;
      const f = clamp((turn.dir > 0 ? 0 : 1) + dx * 1.5); turn.v = 0; turn.f = f; dirty = true;
      return true;
    },
    release: (vx: number) => {
      if (!turn) return;
      turn.held = false; turn.goal = Math.abs(vx) > 0.35 ? (vx > 0 ? 1 : 0) : turn.f > 0.5 ? 1 : 0; turn.v = clamp(vx * 1.5, -5, 5);
    },
    flip: (dir: 1 | -1) => {
      if (turn || o < 0.9 || (dir > 0 && r0 + 2 > maxR) || (dir < 0 && r0 <= 1)) return;
      turn = { dir, f: dir > 0 ? 0 : 1, v: dir * 1.2, held: false, goal: dir > 0 ? 1 : 0 }; dress();
    },
    dispose: () => {
      gone = true; surface.end(); cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", sync); window.removeEventListener("scroll", onScroll); canvas.removeEventListener("webglcontextrestored", again);
      pages.forEach((p) => p.dispose()); [wood, coverMap, coverMetal, edgeTex, blank, glowTex].forEach((x) => x.dispose());
      env.dispose(); disposeScene(scene); renderer.dispose(); renderer.forceContextLoss();
    },
  };
};
