// "L-khizana" (page Khatma): khizana d l-3er3ar b jouj deffat me7fourin, fiha r-reb3a: 30 joz2 f 30 mjelled.
//  - Li t-9raw: jeld khder b dhab. L-7ali: khrej mn s-saff, w d-dhab tale3 fih 9ed ma 9riti. Li b9aw: jeld mtfi, bla dow.
//  - Yed / sba3: jerr -> l-khizana kat-dour. Lamsa 3la mjelled -> kay-khrej w kay-werri wejho.
import {
  BoxGeometry, BufferGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Material, Mesh,
  MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, Shape, SphereGeometry, Sprite, SpriteMaterial, Texture, TorusGeometry, Vector2, AdditiveBlending,
} from "three";
import { toArabicDigits } from "@/lib/quran";
import { applyStudioEnvironment, createGlowTexture, createRubElHizbGeometry } from "./nour3d";
import { CEDAR, C2D, carved, dice, foils, grain, sheet, star8 } from "./khcheb";
import { Spring, clamp, damp, ease, fontsReady, mix, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface KhizanaData { /** l-joz2 li 7na fih (0 = mazal ma bdina) */ juz: number; /** ch7al t9ra mnno (0..1) */ fill: number; done: boolean; /** l-mjelled li khtar l-user (0 = walo) */ sel: number; /** aya mektouba 3la l-3ouloww d l-khizana */ line: string }

const COLS = 10, ROWS = 3, TH = 0.31, BH = 1, DEEP = 0.66, GAP = 0.012, SH = 1.27, IW = COLS * (TH + GAP) + 0.10, IH = ROWS * SH, FR = 0.17, TK = 0.07, OD = 0.98;
const seat = (i: number): [number, number] => { const row = Math.floor(i / COLS), col = i % COLS; return [IW / 2 - 0.05 - (col + 0.5) * (TH + GAP), IH / 2 - (row + 1) * SH + TK / 2]; };

/** Mjelled: dher mdewwer b 5 "3orouq", jouj deffat, w kaghed. aZ: 0 = d-dher, 1 = l-wejh / l-lor, 2 = kaghed */
const volume = () => {
  const pos: number[] = [], uv: number[] = [], z: number[] = [], idx: number[] = [], N = 10, r = TH / 2, dome = 0.075, Y = [0, 0.012, 0.03]; for (const b of [0.13, 0.32, 0.51, 0.70, 0.89]) Y.push(b - 0.022, b - 0.010, b + 0.010, b + 0.022); Y.push(0.97, 0.988, 1); Y.sort((a, b) => a - b);
  const out = (y: number) => { let k = 0; for (const b of [0.13, 0.32, 0.51, 0.70, 0.89]) if (Math.abs(y - b) < 0.015) k = 0.016; if (y < 0.006 || y > 0.994) k = -0.012; return k; };
  const quad = (a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[], k: number) => { const n = pos.length / 3; pos.push(...a, ...b, ...c, ...d); uv.push(...ua, ...ub, ...uc, ...ud); z.push(k, k, k, k); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const base = pos.length / 3; for (const y of Y) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI, q = out(y); pos.push(-Math.cos(a) * (r + q * 0.3), y * BH, Math.sin(a) * dome + q * Math.sin(a) * 0.9); uv.push(i / N, y); z.push(0); }
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  const D = -DEEP, ct = 0.022;
  for (const s of [1, -1]) { // d-deffat
    const x = s * r, xi = s * (r - ct), f = (a: number[], b: number[], c: number[], d: number[], k: number, U = [[0, 0], [1, 0], [1, 1], [0, 1]]) => (s > 0 ? quad(a, b, c, d, U[0], U[1], U[2], U[3], k) : quad(b, a, d, c, U[1], U[0], U[3], U[2], k));
    f([x, 0, 0], [x, 0, D], [x, BH, D], [x, BH, 0], 1); f([xi, 0, D], [xi, 0, 0], [xi, BH, 0], [xi, BH, D], 3); f([x, BH, 0], [x, BH, D], [xi, BH, D], [xi, BH, 0], 3); f([x, 0, D], [xi, 0, D], [xi, BH, D], [x, BH, D], 3);
  }
  const p = r - ct, t = BH - 0.03; quad([-p, t, 0.01], [p, t, 0.01], [p, t, D + 0.03], [-p, t, D + 0.03], [0, 0], [1, 0], [1, 1], [0, 1], 2); quad([p, 0.02, D + 0.03], [-p, 0.02, D + 0.03], [-p, t, D + 0.03], [p, t, D + 0.03], [0, 0], [1, 0], [1, 1], [0, 1], 2);
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new Float32BufferAttribute(uv, 2)); g.setAttribute("aZ", new Float32BufferAttribute(z, 1)); g.setIndex(idx); g.computeVertexNormals(); g.translate(0, 0, -0.075); return g;
};

const GOLD = "#f0c763";
/** 30 dher f teswira we7da (10 x 3). L-alpha = l-blayes d d-dhab */
const spines = (aniso: number) => {
  const cw = 200, ch = 640, W = cw * COLS, H = ch * ROWS;
  const art = (c: C2D, i: number) => {
    const x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch, m = x + cw / 2, at = (v: number) => y + ch * (1 - v); c.strokeStyle = c.fillStyle = GOLD;
    for (const b of [0.13, 0.32, 0.51, 0.70, 0.89]) for (const d of [-0.034, 0.034]) { c.lineWidth = 5; c.beginPath(); c.moveTo(x, at(b + d)); c.lineTo(x + cw, at(b + d)); c.stroke(); }
    c.lineWidth = 9; for (const v of [0.045, 0.965]) { c.beginPath(); c.moveTo(x, at(v)); c.lineTo(x + cw, at(v)); c.stroke(); }
    c.textAlign = "center"; c.textBaseline = "middle"; c.direction = "rtl"; c.font = '700 104px "Amiri", serif'; c.fillText(toArabicDigits(i + 1), m, at(0.605) + 4); c.font = '700 54px "Amiri", serif'; c.fillText("الجزء", m, at(0.795) + 2);
    for (const [v, r] of [[0.415, 44], [0.225, 44]] as const) { c.lineWidth = 5; star8(c, m, at(v), r); c.stroke(); c.lineWidth = 3; star8(c, m, at(v), r * 0.66, 0.765, Math.PI / 8); c.stroke(); star8(c, m, at(v), r * 0.26); c.fill(); }
  };
  const map = sheet(W, H, (c) => { c.fillStyle = "#0a4a31"; c.fillRect(0, 0, W, H); const r = dice(5); for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? "rgba(2, 26, 16, 0.16)" : "rgba(40, 140, 98, 0.12)"; c.fillRect(r() * W, r() * H, 1 + r() * 5, 1 + r() * 4); } for (let i = 0; i < 30; i++) art(c, i); }, { aniso });
  const gilt = sheet(W / 2, H / 2, (c) => { c.scale(0.5, 0.5); c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.save(); for (let i = 0; i < 30; i++) art(c, i); c.restore(); }, { srgb: false, aniso });
  return { map, gilt };
};
/** L-wejh d l-mjelled (nefs l-wa7ed l 30) */
const faceArt = (c: C2D, w: number, h: number) => {
  c.strokeStyle = c.fillStyle = GOLD; const box = (d: number, l: number) => { c.lineWidth = l; c.strokeRect(d, d, w - 2 * d, h - 2 * d); }; box(16, 6); box(28, 2); box(52, 2); box(60, 4); c.save(); c.beginPath(); c.rect(62, 62, w - 124, h - 124); c.clip();
  for (const x of [62, w - 62]) for (const y of [62, h - 62]) for (const [r, l] of [[86, 4], [72, 2], [40, 3]]) { star8(c, x, y, r, 0.82); c.lineWidth = l; c.stroke(); } c.restore();
  for (const [r, l, k] of [[118, 5, 0.86], [104, 2, 0.86], [80, 4, 0.765], [48, 3, 0.765]]) { star8(c, w / 2, h / 2, r, k); c.lineWidth = l; c.stroke(); } star8(c, w / 2, h / 2, 22); c.fill();
};

const LEATHER_HEAD = "attribute float aZ; attribute vec2 aCell; attribute vec4 aOn; varying float vZ; varying vec4 vOn; varying vec2 vCell, vRaw;";
export const makeKhizana: TableMake<KhizanaData> = async ({ renderer, lite, emit }) => {
  await fontsReady([['700 104px "Amiri"', "الجزء٠١٢٣٤٥٦٧٨٩"], ['60px "Amiri Quran"', "وَرَتِّلِ"]]);
  const scene = new Scene(), env = applyStudioEnvironment(renderer, scene), cam = new PerspectiveCamera(24, 1, 0.5, 40), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }; scene.environmentIntensity = 0.24;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), root = new Group(); scene.add(root);
  const mesh = (g: BufferGeometry, m: Material | Material[], p: Object3D = root, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => keep(new MeshStandardMaterial(o)), box = (w: number, h: number, d: number) => keep(new BoxGeometry(w, h, d));

  // ---- Dow
  const sun = new DirectionalLight(0xffdca6, 2.5); sun.position.set(-3.2, 4.6, 6.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.6, bottom: -3.2, near: 2, far: 16 }); scene.add(sun);
  scene.add(new HemisphereLight(0xffe6c0, 0x082318, 0.32)); const glow = new PointLight(0xffc56a, 0, 3.4, 1.7); root.add(glow);

  // ---- Khcheb
  const plainMap = keep(sheet(1024, 512, (c) => grain(c, 1024, 512, { ...CEDAR, seed: 3, knots: 3 }), { aniso, repeat: [1, 1] })), wood = std({ map: plainMap, roughness: 0.52, bumpMap: plainMap, bumpScale: 0.8 }), tallMap = keep(sheet(512, 1024, (c) => grain(c, 512, 1024, { ...CEDAR, tall: true, seed: 21, knots: 2 }), { aniso })), post = std({ map: tallMap, roughness: 0.5, bumpMap: tallMap, bumpScale: 0.8 });
  const brass = std({ color: 0xd8a848, metalness: 1, roughness: 0.27, emissive: 0x2a1a02, emissiveIntensity: 0.6 }), W = IW + 2 * FR;
  mesh(box(FR, IH + 2 * TK, OD), post, root, -(IW + FR) / 2); mesh(box(FR, IH + 2 * TK, OD), post, root, (IW + FR) / 2);
  for (let i = 0; i <= ROWS; i++) { const y = IH / 2 - i * SH; mesh(box(IW, TK, OD - 0.02), wood, root, 0, y, -0.01); if (i) mesh(box(IW, 0.018, 0.02), brass, root, 0, y + 0.012, OD / 2 - 0.012); }
  // L-lor d r-rfouf: 9tifa khedra b njoum, w fanous m-khebbi l-fo9 f kol reff (li fih chi joz2 t9ra: da2i)
  const lamps = { value: [0, 0, 0] as number[] }, velvet = keep(sheet(512, 512, (c) => { c.fillStyle = "#0a3526"; c.fillRect(0, 0, 512, 512); c.strokeStyle = c.fillStyle = "#b28a3a"; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const px = x * 128 + (y % 2) * 64, py = y * 128; c.lineWidth = 3; star8(c, px, py, 30); c.stroke(); star8(c, px, py, 9); c.fill(); } }, { aniso, repeat: [3.2, 1.15] })), back = std({ map: velvet, roughness: 0.95 });
  back.onBeforeCompile = (s) => { s.uniforms.uLamp = lamps; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aRow; varying vec2 vR; varying float vRow;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvR = uv; vRow = aRow;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLamp[3]; varying vec2 vR; varying float vRow;").replace("#include <emissivemap_fragment>", "float la = vRow < 0.5 ? uLamp[0] : vRow < 1.5 ? uLamp[1] : uLamp[2]; totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.36) * la * (0.35 + 3.4 * exp(-(1.0 - vR.y) * 4.2));"); };
  for (let i = 0; i < ROWS; i++) { const g = keep(new PlaneGeometry(IW, SH)); g.setAttribute("aRow", new Float32BufferAttribute([i, i, i, i], 1)); mesh(g, back, root, 0, IH / 2 - (i + 0.5) * SH, -OD / 2 + 0.03).castShadow = false; }

  // ---- L-9a3ida: mjerr b l-7efr w 2 m9abed
  const rich = carved(2048, 240, 120, { aniso, frame: 16 }); keep(rich.map); keep(rich.bump); const richMat = std({ map: rich.map, bumpMap: rich.bump, bumpScale: 3, roughness: 0.5 }), PH = 0.52, PY = -IH / 2 - TK - PH / 2 + 0.03;
  mesh(box(W + 0.10, PH, OD + 0.08), wood, root, 0, PY); mesh(keep(new PlaneGeometry(W - 0.12, PH - 0.13)), richMat, root, 0, PY, OD / 2 + 0.043); mesh(box(W + 0.22, 0.07, OD + 0.18), wood, root, 0, PY + PH / 2); mesh(box(W + 0.24, 0.10, OD + 0.20), wood, root, 0, PY - PH / 2);
  const ring = keep(new TorusGeometry(0.055, 0.011, 10, 28)), knob = keep(new SphereGeometry(0.026, 14, 10)); for (const s of [-1, 1]) { mesh(knob, brass, root, s * W * 0.24, PY + 0.05, OD / 2 + 0.06); mesh(ring, brass, root, s * W * 0.24, PY - 0.012, OD / 2 + 0.066); }
  const foot = keep(new LatheGeometry([[0, 0], [0.075, 0], [0.095, 0.03], [0.06, 0.07], [0.10, 0.13], [0.085, 0.16], [0, 0.16]].map(([x, y]) => new Vector2(x, y)), 24)); for (const x of [-1, 1]) for (const z of [-1, 1]) mesh(foot, wood, root, x * (W / 2 - 0.04), PY - PH / 2 - 0.20, z * (OD / 2 - 0.04));

  // ---- T-taj: 9ous m-fsses, l-aya mektouba b dhab, w khatem d n7as
  const TY = IH / 2 + TK, crown = new Shape(), CW = W / 2 + 0.11; crown.moveTo(-CW, 0); crown.lineTo(CW, 0); crown.lineTo(CW, 0.40); crown.quadraticCurveTo(CW - 0.02, 0.50, CW - 0.16, 0.50); foils(crown, -CW + 0.16, CW - 0.16, 0.50, 0.40, 9); crown.quadraticCurveTo(-CW + 0.02, 0.50, -CW, 0.40); crown.closePath();
  const cg = keep(new ExtrudeGeometry(crown, { depth: OD + 0.04, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 10 })), cu = cg.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) / 3.8 + 0.5, cu.getY(i) / 0.95);
  const lace = carved(2048, 512, 128, { aniso }); keep(lace.map); keep(lace.bump); mesh(cg, [std({ map: lace.map, bumpMap: lace.bump, bumpScale: 3, roughness: 0.55 }), wood], root, 0, TY, -OD / 2 - 0.02);
  const LW = W - 0.10, LH = 0.36, words = { text: "" }, writeLine = (c: C2D, metal: boolean) => {
    if (metal) { c.fillStyle = "#000"; c.fillRect(0, 0, 1536, 160); } else { const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, "#0c4a33"); g.addColorStop(1, "#083526"); c.fillStyle = g; c.fillRect(0, 0, 1536, 160); }
    c.strokeStyle = c.fillStyle = GOLD; c.lineWidth = 5; c.strokeRect(9, 9, 1518, 142); c.lineWidth = 2; c.strokeRect(19, 19, 1498, 122); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.direction = "rtl"; let px = 74; do { c.font = `${px}px "Amiri Quran", "Amiri", serif`; px -= 2; } while (c.measureText(words.text).width > 1160 && px > 30); c.fillText(words.text, 768, 104);
    for (const x of [92, 1444]) { c.lineWidth = 4; star8(c, x, 80, 38); c.stroke(); star8(c, x, 80, 15); c.fill(); }
  };
  const lineMat = std({ roughness: 0.55, metalness: 1 }), band = mesh(keep(new PlaneGeometry(LW, LH)), lineMat, root, 0, TY + 0.255, OD / 2 + 0.046); band.castShadow = false; mesh(box(LW + 0.06, LH + 0.06, 0.02), brass, root, 0, TY + 0.255, OD / 2 + 0.032).castShadow = false;
  const badge = keep(createRubElHizbGeometry(0.125, 0.096, 0.045, 0.03)); mesh(badge, brass, root, 0, TY + 0.64, OD / 2 + 0.06);

  // ---- D-deffat: l-wejh me7four, w l-dakhel hetta houwa
  const door = carved(640, 1344, 160, { aniso, frame: 58 }); keep(door.map); keep(door.bump); const doorMat = std({ map: door.map, bumpMap: door.bump, bumpScale: 4, roughness: 0.5 }), DW = W / 2, DH = IH + 2 * TK + 0.02, hinges = [-1, 1].map((s) => { const g = new Group(); g.position.set(s * (W / 2 + 0.012), 0, OD / 2 + 0.012); root.add(g); mesh(box(DW - 0.006, DH, 0.06), [post, post, wood, wood, doorMat, doorMat], g, -s * (DW / 2 + 0.004), 0, 0.03); for (const z of [-0.02, 0.08]) { mesh(ring, brass, g, -s * (DW - 0.09), 0.0, z + (z > 0 ? 0.012 : -0.012)); mesh(knob, brass, g, -s * (DW - 0.09), 0.06, z); } return g; });

  // ---- 30 mjelled
  const skin = spines(aniso); keep(skin.map); keep(skin.gilt); const cover = keep(sheet(448, 640, (c) => { c.fillStyle = "#0a4a31"; c.fillRect(0, 0, 448, 640); faceArt(c, 448, 640); }, { aniso })), coverGilt = keep(sheet(448, 640, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 448, 640); faceArt(c, 448, 640); }, { srgb: false, aniso }));
  const bg = keep(volume()), cells = new Float32Array(60), on = new InstancedBufferAttribute(new Float32Array(120), 4); for (let i = 0; i < 30; i++) { cells[i * 2] = (i % COLS) / COLS; cells[i * 2 + 1] = 1 - (Math.floor(i / COLS) + 1) / ROWS; } bg.setAttribute("aCell", new InstancedBufferAttribute(cells, 2)); bg.setAttribute("aOn", on);
  const leather = std({ roughness: 0.5, side: DoubleSide });
  leather.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSpine: { value: skin.map }, uGilt: { value: skin.gilt }, uFace: { value: cover }, uFaceG: { value: coverGilt } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${LEATHER_HEAD}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvZ = aZ; vOn = aOn; vCell = aCell; vRaw = uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uSpine, uGilt, uFace, uFaceG; varying float vZ; varying vec4 vOn; varying vec2 vCell, vRaw; float gilt_, read_;")
      .replace("#include <map_fragment>", /* glsl */ `
  // vOn: x = 9ed ma t9ra (0..1), y = d-dow d r-reff, z = mkhtar / t7t s-sba3
  read_ = smoothstep(vRaw.y - 0.02, vRaw.y + 0.004, vOn.x * 1.03); gilt_ = 0.0; vec3 lea = vec3(0.0);
  if (vZ < 0.5) { vec2 q = vCell + vec2(clamp(vRaw.x, 0.02, 0.98), clamp(vRaw.y, 0.004, 0.996)) / vec2(${COLS}.0, ${ROWS}.0); lea = texture2D(uSpine, q).rgb; gilt_ = texture2D(uGilt, q).r; }
  else if (vZ < 1.5) { lea = texture2D(uFace, vRaw).rgb; gilt_ = texture2D(uFaceG, vRaw).r; read_ = max(step(0.001, vOn.x) * read_, smoothstep(0.55, 0.95, vOn.z)); }
  else if (vZ < 2.5) { float l = 0.80 + 0.2 * step(0.35, fract(vRaw.x * 26.0)); lea = vec3(0.80, 0.66, 0.40) * l; read_ = 1.0; }
  else lea = vec3(0.012, 0.10, 0.065);
  float grey = dot(lea, vec3(0.3, 0.6, 0.1)); vec3 dull = vZ < 2.5 && vZ > 1.5 ? lea : mix(vec3(0.052, 0.030, 0.018), vec3(0.20, 0.135, 0.066), gilt_) * (0.75 + grey);
  diffuseColor.rgb = mix(dull, lea, read_); gilt_ *= read_;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(vZ > 1.5 && vZ < 2.5 ? 0.85 : 0.52, 0.26, gilt_);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = gilt_ * 0.95;")
      .replace("#include <emissivemap_fragment>", /* glsl */ `
  { float edge = vOn.x > 0.001 && vOn.x < 0.999 && vZ < 0.5 ? exp(-abs(vRaw.y - vOn.x) * 46.0) : 0.0;
  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.44) * (vOn.y * (0.05 + 0.42 * smoothstep(0.45, 1.0, vRaw.y)) + vOn.z * 0.30 + gilt_ * 0.16) + vec3(1.0, 0.68, 0.24) * edge * 1.1; }`);
  };
  const books = keep(new InstancedMesh(bg, leather, 30)); books.castShadow = books.receiveShadow = true; books.frustumCulled = false; root.add(books);
  // Cherit d l-mjelled l-7ali
  const silk = std({ color: 0xc98a2b, roughness: 0.4, side: DoubleSide }), ribbon = mesh(keep((() => { const p: number[] = [], ix: number[] = [], n = 22; for (let i = 0; i <= n; i++) { const k = i / n, d = k * 0.95; for (const s of [-1, 1]) p.push(0.088 + s * 0.017 + Math.sin(k * 5) * 0.010, d < 0.16 ? 0 : -(d - 0.16), d < 0.16 ? -0.10 + d : 0.058 + Math.sin(k * 7) * 0.010); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })()), silk);
  const glowTex: Texture = keep(createGlowTexture()), halo = new Sprite(keep(new SpriteMaterial({ map: glowTex, color: 0xffc765, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }))); halo.scale.set(1.5, 2.2, 1); root.add(halo);

  /* ---- 7araka ---- */
  let data: KhizanaData | null = null, yaw = 0, spin = 0, opened = 0, begun = false, vw = 1, swing = 2.6, sunMoved = true; const pull: Spring[] = Array.from({ length: 30 }, () => ({ x: 0, v: 0 })), turn: Spring[] = Array.from({ length: 30 }, () => ({ x: 0, v: 0 })), lit = new Float32Array(30), fill = new Float32Array(30), doors: Spring = { x: 0, v: 0 }, o = new Object3D(), ray = new Raycaster(), P = new Vector2();
  const frame = (dt: number, _t: number, hand: TableHand): boolean => {
    const d = data!; let busy = !begun; if (!begun) { begun = true; opened = 0; } opened += dt;
    if (hand.down) { spin = hand.dx / Math.max(1, vw) / Math.max(dt, 0.008); yaw += (hand.dx / Math.max(1, vw)) * 1.9; } else { yaw += spin * dt * 1.2; spin *= Math.exp(-dt * 4.2); if (Math.abs(spin) < 0.35) yaw = damp(yaw, 0, 1.15, dt); }
    const lim = 0.72; if (Math.abs(yaw) > lim) yaw = damp(yaw, Math.sign(yaw) * lim, 14, dt); if (Math.abs(yaw) > 0.002 || Math.abs(spin) > 0.01) busy = true; else if (!hand.down) yaw = 0;
    busy = spring(doors, opened > 0.25 ? 1 : 0, 15, 6.4, dt) || busy; const a = doors.x * swing; if (Math.abs(hinges[0].rotation.y + a) > 1e-4) { hinges[0].rotation.y = -a; hinges[1].rotation.y = a; sunMoved = true; }
    let hot = -1; if (hand.at && !hand.down) { const hit = pick(hand.at[0], hand.at[1]); hot = hit ? hit[1] - 1 : -1; }
    for (let i = 0; i < 30; i++) {
      const n = i + 1, read = d.done || n < d.juz ? 1 : n === d.juz ? Math.max(0.05, d.fill) : 0, go = opened > 0.55 + i * 0.028; const f0 = fill[i], l0 = lit[i]; fill[i] = go ? damp(f0, read, 5, dt) : f0; lit[i] = go ? damp(l0, d.done || (n <= d.juz && d.juz > 0) ? 1 : 0.12, 5, dt) : l0; if (Math.abs(fill[i] - f0) + Math.abs(lit[i] - l0) > 0.0004) busy = true;
      const sel = d.sel === n, now = n === d.juz && !d.done, px = pull[i].x, tx = turn[i].x; if (spring(pull[i], go ? (sel ? 1 : now && !d.sel ? 0.42 : hot === i ? 0.2 : now ? 0.24 : 0) : 0, 62, 11, dt)) busy = true; if (spring(turn[i], sel && go ? 1 : 0, 34, 9.5, dt)) busy = true; if (Math.abs(pull[i].x - px) + Math.abs(turn[i].x - tx) > 1e-4) sunMoved = true;
      const [x, y] = seat(i), p = pull[i].x, r = turn[i].x, s = 0.93 + ((i * 7) % 5) * 0.012; o.position.set(mix(x, clamp(x, -IW / 2 + 0.55, IW / 2 - 0.55), r), y + p * 0.05 + r * 0.05, OD / 2 - 0.10 + p * 0.52 + r * 0.42); o.rotation.set(0, r * -0.95, p * 0.0); o.scale.set(1, s, 1); o.updateMatrix(); books.setMatrixAt(i, o.matrix); on.setXYZW(i, fill[i], lit[i], clamp(sel ? 1 : hot === i ? 0.7 : now ? 0.35 : 0), 0);
      if (now) { const [cx, cy, cz] = o.position.toArray(); ribbon.position.set(cx, cy + s * BH + 0.004, cz); ribbon.visible = !sel; glow.position.set(cx, cy + 0.9, cz + 0.55); halo.position.set(cx, cy + 0.5, cz - 0.05); }
    }
    if (!d.juz || d.done) ribbon.visible = false; books.instanceMatrix.needsUpdate = on.needsUpdate = true; books.boundingSphere = null;
    const g = d.juz && !d.done ? ease((opened - 1) / 1.2) : 0; glow.intensity = g * 1.5; halo.material.opacity = g * 0.26; if (opened < 2.6) busy = true;
    for (let i = 0; i < ROWS; i++) { let s = 0; for (let k = 0; k < COLS; k++) s += lit[i * COLS + k]; lamps.value[i] = 0.16 + 0.84 * (s / COLS); }
    root.rotation.y = yaw + hand.lookX * 0.10; root.rotation.x = -hand.lookY * 0.03 + 0.012; if (sunMoved || opened < 0.1 || busy) { renderer.shadowMap.needsUpdate = true; sunMoved = false; }
    return busy;
  };
  const pick = (x: number, y: number): [string, number] | null => { root.updateMatrixWorld(); ray.setFromCamera(P.set(x, y), cam); const hit = ray.intersectObject(books, false)[0]; return hit?.instanceId === undefined ? null : ["juz", hit.instanceId + 1]; };
  const piece: TablePiece<KhizanaData> = {
    scene, cam, frame, pick,
    set: (d: KhizanaData) => { const was = data; data = d; if (was && was.sel !== d.sel) emit("sel", d.sel); if (words.text !== d.line) { words.text = d.line; lineMat.map?.dispose(); lineMat.metalnessMap?.dispose(); lineMat.map = sheet(1536, 160, (c) => writeLine(c, false), { aniso }); lineMat.metalnessMap = sheet(1536, 160, (c) => writeLine(c, true), { srgb: false, aniso }); lineMat.needsUpdate = true; } },
    size: (w: number, h: number) => { vw = w; cam.aspect = w / h; const T = TY + 0.98, B = PY - PH / 2 - 0.24, hh = (T - B) / 2, vf = Math.tan((cam.fov * Math.PI) / 360), broad = w / h > 0.95, wide = W / 2 + (broad ? 1.34 : 0.26), dist = Math.max(hh / vf, wide / (vf * cam.aspect)) + OD / 2 + 0.12, my = (T + B) / 2; cam.position.set(0, my + 0.42, dist); cam.lookAt(0, my, 0); cam.updateProjectionMatrix(); swing = broad ? 2.16 : 2.6; sunMoved = true; },
    dispose: () => { lineMat.map?.dispose(); lineMat.metalnessMap?.dispose(); bin.forEach((x) => x.dispose()); env.dispose(); },
  };
  return piece;
};
