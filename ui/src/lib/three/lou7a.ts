// "L-lou7" (page Hifd): lou7a d l-msid b jouj wjouh, b7al f l-m3mmerat: wejh fih dars l-yawm mektoub b s-smagh, w l-wejh l-akhor fih l-mouraja3a.
//  - L-9lem kay-kteb s-ster b ster mli kat-bda. Mli d-dars kay-tbeddel, l-lou7 kay-t-mehha b l-ma w kay-t-3awd y-t-kteb.
//  - Yed / sba3: jerr -> l-lou7 kay-dour l l-wejh l-akhor. Aya li kat-t-sem3 kat-dwi.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, LatheGeometry, Material, Mesh, MeshStandardMaterial, Object3D, Path, PerspectiveCamera,
  PointLight, Raycaster, Scene, Shape, ShapeGeometry, Sprite, SpriteMaterial, Texture, TubeGeometry, Vector2, Vector3,
} from "three";
import { fetchChapter } from "@/services/quran/quranText";
import { toArabicDigits } from "@/lib/quran";
import { wordsOf } from "@/lib/mushafPaint";
import { applyStudioEnvironment, createGlowTexture, createRubElHizbGeometry } from "./nour3d";
import { C2D, carved, dice, grain, sheet, star8 } from "./khcheb";
import { Spring, clamp, damp, ease, fontsReady, mix, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface Lesson { surah: number; from: number; to: number }
export interface Lou7Data { /** d-dars (null = walo) */ front: Lesson | null; /** l-mouraja3a: smiya + ra9m l-ayat, w l-lon (0 mzyan .. 2 khassou khedma) */ back: { text: string; tone: number }[]; more: number; /** l-wejh li khtar l-user */ face: 0 | 1; /** l-aya li kat-t-sem3 (0 = walo) */ play: number; title: string }

const W = 1.62, H = 2.06, D = 0.075, CW = 1080, CH = 1374, PADX = 122, TOP = 190, BOT = 130, FACE_Y = 0.02;
interface Row { x0: number; x1: number; y: number; t0: number; t1: number }
interface Page { tex: Texture; rows: Row[]; spans: Map<number, [number, number]>; id: string }

const outline = (s: Shape | Path, k = 0) => { const w = W / 2 - k, b = k, t = H - k, r = 0.07, n = 0.20 - k * 0.5, hr = 0.27 - k; s.moveTo(-w + r, b); s.lineTo(w - r, b); s.quadraticCurveTo(w, b, w, b + r); s.lineTo(w, t - 0.12); s.quadraticCurveTo(w, t, w - 0.14, t); s.quadraticCurveTo(n + 0.05, t, n, t + 0.10); s.bezierCurveTo(hr + 0.04, t + 0.16, hr + 0.06, t + 0.52, 0, t + 0.54); s.bezierCurveTo(-hr - 0.06, t + 0.52, -hr - 0.04, t + 0.16, -n, t + 0.10); s.quadraticCurveTo(-n - 0.05, t, -w + 0.14, t); s.quadraticCurveTo(-w, t, -w, t - 0.12); s.lineTo(-w, b + r); s.quadraticCurveTo(-w, b, -w + r, b); };

/** L-wejh: khcheb mesloul b s-selsal, w tezwi9a d l-7afa (khder, mghra, zre9) */
const clay = (aniso: number) => sheet(CW, CH, (c) => {
  grain(c, CW, CH, { base: "#8a5a30", dark: "#4a2810", light: "#c08a52", tall: true, seed: 31, knots: 0 }); const r = dice(17);
  c.fillStyle = "rgba(226, 208, 168, 0.90)"; c.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80, e = 34 + r() * 7; const p = a * 4, s = Math.floor(p) % 4, f = p % 1, q = [[e + f * (CW - 2 * e), e], [CW - e, e + f * (CH - 2 * e)], [CW - e - f * (CW - 2 * e), CH - e], [e, CH - e - f * (CH - 2 * e)]][s]; c.lineTo(q[0], q[1]); } c.closePath(); c.fill();
  for (let i = 0; i < 260; i++) { const y = r() * CH; c.strokeStyle = r() > 0.5 ? `rgba(255, 246, 220, ${0.03 + r() * 0.07})` : `rgba(140, 100, 54, ${0.03 + r() * 0.06})`; c.lineWidth = 2 + r() * 16; c.beginPath(); c.moveTo(40 + r() * 400, y); c.bezierCurveTo(300, y + r() * 40 - 20, 700, y + r() * 40 - 20, CW - 40 - r() * 400, y + r() * 30 - 15); c.stroke(); }
  const box = (d: number, w: number, col: string) => { c.lineWidth = w; c.strokeStyle = col; c.strokeRect(d, d, CW - 2 * d, CH - 2 * d); }; box(58, 5, "#7a2f16"); box(98, 4, "#7a2f16"); box(78, 30, "rgba(20, 92, 66, 0.16)");
  const nx = 24, ny = 31; for (let i = 0; i < nx; i++) for (const y of [78, CH - 78]) gem(c, mix(78, CW - 78, (i + 0.5) / nx), y, i); for (let i = 1; i < ny; i++) for (const x of [78, CW - 78]) gem(c, x, mix(78, CH - 78, i / ny), i);
  for (const x of [78, CW - 78]) for (const y of [78, CH - 78]) { c.fillStyle = "#e4d2a8"; c.fillRect(x - 27, y - 27, 54, 54); c.fillStyle = "#14614a"; star8(c, x, y, 30); c.fill(); c.fillStyle = "#e7c469"; star8(c, x, y, 16); c.fill(); c.fillStyle = "#7a2f16"; star8(c, x, y, 7); c.fill(); }
}, { aniso });
const gem = (c: C2D, x: number, y: number, i: number) => { c.fillStyle = ["#14614a", "#b4662a", "#1f4f7a"][i % 3]; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.fillStyle = "#ecdcb4"; c.fillRect(-3.4, -3.4, 6.8, 6.8); c.restore(); };

/** L-7ber: R = s-smagh, G = we9t l-ktaba (0..1), B = l-7ber l-mlewwen (ar9am l-ayat, 3onwan) */
const inkSheet = (id: string, aniso: number, draw: (c: C2D) => { rows: Row[]; spans?: Map<number, [number, number]> }): Page => {
  let info: ReturnType<typeof draw> = { rows: [] }; const tex = sheet(CW, CH, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, CW, CH); info = draw(c); }, { srgb: false, aniso }); return { tex, rows: info.rows, spans: info.spans ?? new Map(), id };
};
const clock = (c: C2D, r: Row, h: number) => { const g = c.createLinearGradient(r.x1, 0, r.x0, 0), a = Math.round(r.t0 * 255), b = Math.round(r.t1 * 255); g.addColorStop(0, `rgb(0,${a},0)`); g.addColorStop(1, `rgb(0,${b},0)`); c.fillStyle = g; c.fillRect(0, r.y - h, CW, h * 1.02); };

const lessonPage = async (l: Lesson, aniso: number): Promise<Page> => {
  const ch = await fetchChapter(l.surah, "ar"), verses = ch.verses.slice(l.from - 1, l.to), cv = document.createElement("canvas").getContext("2d")!, FW = CW - 2 * PADX, FH = CH - TOP - BOT, LH = 2.02;
  type W_ = { s: string; ayah: number; mark: boolean; w: number }; const all: W_[] = verses.flatMap((v) => [...wordsOf(v.text).map((s) => ({ s, ayah: v.id, mark: false, w: 0 })), { s: `\u06DD${toArabicDigits(v.id)}`, ayah: v.id, mark: true, w: 0 }]);
  cv.font = '100px "Amiri Quran", "Amiri", serif'; cv.direction = "rtl"; all.forEach((x) => { x.w = cv.measureText(x.s).width / 100; });
  const wrap = (words: W_[], px: number) => { const out: W_[][] = [[]]; let x = 0; for (const wd of words) { const n = wd.w * px; if (out[out.length - 1].length && x + n > FW) { out.push([]); x = 0; } out[out.length - 1].push(wd); x += n + px * 0.24; } return out; };
  let words = all, px = 92, lines = wrap(words, px); while (lines.length * px * LH > FH && px > 46) { px -= 1.5; lines = wrap(words, px); }
  let more = false; while (lines.length * px * LH > FH - (more ? px : 0)) { const last = words[words.length - 1].ayah, cut = words.filter((x) => x.ayah !== last); if (!cut.length) { if (px <= 22) break; px -= 1.5; lines = wrap(words, px); continue; } more = true; words = cut; lines = wrap(words, px); } // dars twil: ayat kamlin ghir, 3emmerna ma n-9et3o aya
  return inkSheet(`${l.surah}:${l.from}-${l.to}`, aniso, (c) => {
    const lh = Math.min(px * 2.5, (FH - (more ? px : 0)) / lines.length), y0 = TOP + (FH - lines.length * lh) / 2, rows: Row[] = lines.map((ln, i) => { const w = ln.reduce((s, x) => s + x.w * px, 0) + (ln.length - 1) * px * 0.24, full = i < lines.length - 1 && w > FW * 0.72, half = full ? FW / 2 : w / 2; return { x0: CW / 2 - half, x1: CW / 2 + half, y: y0 + (i + 1) * lh, t0: i / lines.length, t1: (i + 0.96) / lines.length }; }), spans = new Map<number, [number, number]>();
    rows.forEach((r) => clock(c, r, lh)); c.globalCompositeOperation = "lighter"; c.font = `${px}px "Amiri Quran", "Amiri", serif`; c.direction = "rtl"; c.textAlign = "right"; c.textBaseline = "alphabetic";
    lines.forEach((ln, i) => { const r = rows[i], sum = ln.reduce((s, x) => s + x.w * px, 0), gap = ln.length > 1 ? (r.x1 - r.x0 - sum) / (ln.length - 1) : 0; let x = r.x1; for (const wd of ln) { const at = (q: number) => mix(r.t0, r.t1, clamp((r.x1 - q) / Math.max(1, r.x1 - r.x0))), a = at(x), b = at(x - wd.w * px), sp = spans.get(wd.ayah); spans.set(wd.ayah, sp ? [sp[0], b] : [a, b]); c.fillStyle = wd.mark ? "#00f" : "#f00"; c.strokeStyle = c.fillStyle; c.lineWidth = px * (wd.mark ? 0.012 : 0.026); c.lineJoin = "round"; c.strokeText(wd.s, x, r.y - lh * 0.40); c.fillText(wd.s, x, r.y - lh * 0.40); x -= wd.w * px + gap; } });
    c.fillStyle = "#00f"; c.textAlign = "center"; if (more) c.fillText("…", CW / 2, CH - BOT + 4); c.font = '700 50px "Amiri", serif'; c.fillText(`${ch.name.startsWith("سورة") ? "" : "سورة "}${ch.name}`, CW / 2, 164); return { rows, spans };
  });
};
const reviewPage = (d: Lou7Data, aniso: number) => inkSheet(JSON.stringify([d.back, d.more, d.title]), aniso, (c) => {
  const n = d.back.length + (d.more ? 1 : 0), FH = CH - TOP - BOT - 40, lh = Math.min(132, FH / Math.max(1, n)), y0 = TOP + 50 + Math.max(0, (FH - n * lh) / 2) * 0.55, rows: Row[] = []; for (let i = 0; i < n; i++) rows.push({ x0: PADX + 20, x1: CW - PADX - 20, y: y0 + (i + 1) * lh, t0: i / n, t1: (i + 0.9) / n });
  rows.forEach((r) => clock(c, r, lh)); c.globalCompositeOperation = "lighter"; c.direction = "rtl"; c.textBaseline = "alphabetic"; const px = Math.min(62, lh * 0.56);
  d.back.forEach((b, i) => { const r = rows[i], y = r.y - lh * 0.34; c.font = `700 ${px}px "Amiri", serif`; c.textAlign = "right"; c.fillStyle = "#f00"; c.fillText(b.text, r.x1 - 62, y); c.fillStyle = "#00f"; star8(c, r.x1 - 16, y - px * 0.28, b.tone === 2 ? 21 : 16); if (b.tone) c.fill(); else { c.lineWidth = 5; c.strokeStyle = "#00f"; c.stroke(); } c.strokeStyle = "rgba(255, 0, 0, 0.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(r.x0, r.y - lh * 0.02); c.lineTo(r.x1, r.y - lh * 0.02); c.stroke(); });
  if (d.more) { c.fillStyle = "#f00"; c.textAlign = "center"; c.font = `700 ${px * 0.8}px "Amiri", serif`; c.fillText(`+ ${toArabicDigits(d.more)}`, CW / 2, rows[n - 1].y - lh * 0.34); } c.fillStyle = "#00f"; c.textAlign = "center"; c.font = '700 52px "Amiri", serif'; c.fillText(d.title, CW / 2, 176); return { rows };
});

export const makeLou7: TableMake<Lou7Data> = async ({ renderer, lite, wake, emit }) => {
  await fontsReady([['60px "Amiri Quran"', "وَلَقَدۡ يَسَّرۡنَا"], ['700 60px "Amiri"', "سورة ٠١٢"]]);
  const scene = new Scene(), env = applyStudioEnvironment(renderer, scene), cam = new PerspectiveCamera(24, 1, 0.5, 40), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }; scene.environmentIntensity = 0.30; const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), root = new Group(); scene.add(root);
  const mesh = (g: BufferGeometry, m: Material | Material[], p: Object3D, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => keep(new MeshStandardMaterial(o));
  const sun = new DirectionalLight(0xffdfae, 2.2); sun.position.set(-2.6, 4.4, 5.2); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5; Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.8, bottom: -2.2, near: 1.5, far: 13 }); sun.target.position.set(0, 0.8, 0); scene.add(sun, sun.target); scene.add(new HemisphereLight(0xffecc8, 0x0a2a1e, 0.5)); const rim = new PointLight(0xffb95e, 5, 7, 1.8); rim.position.set(1.9, 2.3, -1.7); scene.add(rim);

  // ---- L-lou7
  const board = new Shape(); outline(board); const hole = new Path(); hole.absellipse(0, H + 0.315, 0.105, 0.125, 0, Math.PI * 2, true); board.holes.push(hole);
  const boardGeo = keep(new ExtrudeGeometry(board, { depth: D, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 4, curveSegments: 18 })); boardGeo.translate(0, 0, -D / 2); { const u = boardGeo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 1.9 + 0.5, u.getY(i) / 2.7); }
  const woodMap = keep(sheet(1024, 1400, (c) => grain(c, 1024, 1400, { base: "#7c4a22", dark: "#34180a", light: "#b87a42", tall: true, seed: 9, knots: 3 }), { aniso })), wood = std({ map: woodMap, bumpMap: woodMap, bumpScale: 1, roughness: 0.46 }), tab = new Group(); root.add(tab); mesh(boardGeo, wood, tab);
  const clayMap = keep(clay(aniso)), FW = W - 0.10, FH = H - 0.10, blank = keep(sheet(4, 4, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 4, 4); }, { srgb: false })), sides = [0, 1].map((i) => {
    const u = { uInk: { value: blank as Texture }, uWrite: { value: 0 }, uWash: { value: 0 }, uSpan: { value: new Vector2(-1, -1) } }, m = std({ map: clayMap, bumpMap: clayMap, bumpScale: 0.6, roughness: 0.82 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vF;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvF = uv;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vF; uniform sampler2D uInk; uniform float uWrite, uWash; uniform vec2 uSpan; float wet_; float n2_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1.0, 0.0), vec2(12.9, 78.2)), dot(i + vec2(0.0, 1.0), vec2(12.9, 78.2)), dot(i + 1.0, vec2(12.9, 78.2)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }")
        .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
  { // L-ma kay-hbet mn l-fo9: l-7ber kay-siyel w kay-dbal
    float front = uWash * 1.5 - (1.0 - vF.y) - 0.16 * n2_(vF * vec2(14.0, 2.0)), run = smoothstep(0.0, 0.45, front); wet_ = smoothstep(0.0, 0.05, front) * (1.0 - smoothstep(0.82, 1.0, uWash));
    vec2 q = vF + vec2(0.012 * (n2_(vF * 40.0) - 0.5), 0.10 + 0.05 * n2_(vec2(vF.x * 60.0, 1.0))) * run; vec4 k = texture2D(uInk, q); float gone = 1.0 - smoothstep(0.1, 0.9, run), g = texture2D(uInk, vF).g, on = smoothstep(g - 0.002, g + 0.004, uWrite * 1.02), fresh = exp(-max(uWrite * 1.02 - g, 0.0) * 14.0) * step(uWrite, 0.999);
    float ink = k.r * on * gone, hue = k.b * smoothstep(0.0, 0.06, uWrite) * gone; vec3 smagh = mix(vec3(0.050, 0.020, 0.008), vec3(0.11, 0.045, 0.014), n2_(vF * 90.0));
    float say = uSpan.x < 0.0 ? 0.0 : smoothstep(uSpan.x - 0.003, uSpan.x + 0.001, g) * (1.0 - smoothstep(uSpan.y - 0.001, uSpan.y + 0.003, g));
    diffuseColor.rgb *= 1.0 - 0.38 * wet_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, 0.82, 0.40), say * 0.75 * step(0.10, vF.x) * step(vF.x, 0.90)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(smagh, vec3(0.02, 0.16, 0.10), say * 0.5), ink * (0.93 + 0.07 * n2_(vF * 150.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.055, 0.020), hue * 0.95); wet_ = max(wet_, max(ink * 0.45, ink * fresh)); }`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, 0.22, wet_);"); };
    const face = new ShapeGeometry(new Shape([new Vector2(-FW / 2, 0), new Vector2(FW / 2, 0), new Vector2(FW / 2, FH), new Vector2(-FW / 2, FH)])); { const p = face.attributes.position, a = face.attributes.uv; for (let j = 0; j < p.count; j++) a.setXY(j, p.getX(j) / FW + 0.5, p.getY(j) / FH); } const o = mesh(keep(face), m, tab, 0, 0.05, (i ? -1 : 1) * (D / 2 + 0.0235)); if (i) o.rotation.y = Math.PI; o.castShadow = false; return { u, mesh: o, page: null as Page | null, next: null as Page | null, phase: "idle" as "idle" | "wash" | "write", t: 0 };
  });

  // ---- L-9a3ida: khatem d l-khcheb + n7as, w ch-che99 li fih l-lou7
  const brass = std({ color: 0xd8a848, metalness: 1, roughness: 0.28, emissive: 0x2a1a02, emissiveIntensity: 0.5 }), green = std({ color: 0x0b3a2a, roughness: 0.42, metalness: 0.1 }), slab = (r: number, d: number, y: number, m: Material) => { const g = createRubElHizbGeometry(r, r * 0.765, 0, d); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 8); mesh(keep(g), m, root, 0, y); };
  slab(1.34, 0.05, -0.20, green); slab(1.37, 0.02, -0.255, brass); slab(1.50, 0.05, -0.315, green); slab(1.53, 0.02, -0.365, brass); const cut = carved(1024, 160, 80, { aniso, frame: 12 }); keep(cut.map); keep(cut.bump); const rich = std({ map: cut.map, bumpMap: cut.bump, bumpScale: 3, roughness: 0.5 });
  const foot = new Group(); root.add(foot); const bar = keep(new BoxGeometry(1.30, 0.20, 0.13)); for (const s of [-1, 1]) mesh(bar, [wood, wood, wood, wood, rich, rich], foot, 0, -0.045, s * 0.135); mesh(keep(new BoxGeometry(1.36, 0.045, 0.44)), wood, foot, 0, -0.135);

  // ---- D-dwaya (fakhar d Fas) w l-9lem d l-9seb
  const pot = sheet(1024, 256, (c) => { c.fillStyle = "#efe6cf"; c.fillRect(0, 0, 1024, 256); c.strokeStyle = c.fillStyle = "#0f5a44"; c.lineWidth = 7; for (const y of [22, 40, 214, 232]) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); } for (let i = 0; i < 8; i++) { const x = i * 128 + 64; c.lineWidth = 8; star8(c, x, 127, 62); c.stroke(); c.fillStyle = "#1b4f86"; star8(c, x, 127, 34); c.fill(); c.fillStyle = "#e0b24c"; star8(c, x, 127, 13); c.fill(); c.fillStyle = "#0f5a44"; c.save(); c.translate(x + 64, 127); c.rotate(Math.PI / 4); c.fillRect(-13, -13, 26, 26); c.restore(); } }, { aniso }); keep(pot);
  const jar = new Group(); jar.position.set(0.86, -0.17, 0.72); root.add(jar); mesh(keep(new LatheGeometry([[0, 0], [0.13, 0], [0.155, 0.02], [0.185, 0.10], [0.18, 0.17], [0.13, 0.235], [0.085, 0.255], [0.088, 0.285], [0.105, 0.295], [0.10, 0.31], [0.072, 0.305], [0.066, 0.25], [0, 0.245]].map(([x, y]) => new Vector2(x, y)), 48)), std({ map: pot, roughness: 0.18, envMapIntensity: 1.6 }), jar); mesh(keep(new CylinderGeometry(0.067, 0.067, 0.004, 24)), std({ color: 0x120804, roughness: 0.05 }), jar, 0, 0.262);
  const reed = keep(sheet(64, 512, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "#a87a38"); g.addColorStop(0.5, "#dcb468"); g.addColorStop(1, "#9a6c2e"); c.fillStyle = g; c.fillRect(0, 0, 64, 512); c.fillStyle = "rgba(70, 38, 10, 0.7)"; for (const y of [130, 330]) c.fillRect(0, y, 64, 5); c.fillStyle = "#1c0c04"; c.fillRect(0, 486, 64, 26); }, { aniso })), penMat = std({ map: reed, roughness: 0.42 });
  const penGeo = keep((() => { const g = new CylinderGeometry(0.021, 0.021, 0.86, 16, 24), p = g.attributes.position; g.translate(0, 0.43, 0); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0.12) { const k = y / 0.12; p.setZ(i, Math.min(p.getZ(i), mix(-0.012, 0.021, k)) * mix(0.55, 1, k)); p.setX(i, p.getX(i) * mix(0.42, 1, k)); } } g.computeVertexNormals(); return g; })()), pen = new Group(); mesh(penGeo, penMat, pen); root.add(pen); const spare = new Group(); mesh(penGeo, penMat, spare); spare.position.set(0.845, 0.06, 0.705); spare.rotation.set(0.10, 0.4, -0.30); root.add(spare);
  // Tesbi7 d l-3oud 7da l-lou7
  const beadG = keep(new LatheGeometry([[0, -0.034], [0.024, -0.026], [0.035, 0], [0.024, 0.026], [0, 0.034]].map(([x, y]) => new Vector2(x, y)), 14)), beadM = std({ color: 0x6b2f14, roughness: 0.25 }), loop = new CatmullRomCurve3([[-1.02, 0.40], [-0.72, 0.62], [-0.50, 0.90], [-0.66, 1.10], [-0.96, 1.02], [-1.16, 0.78], [-1.18, 0.52]].map(([x, z]) => new Vector3(x * 0.96, -0.142, z * 0.9)), true); for (let i = 0; i < 33; i++) { const p = loop.getPointAt(i / 33), q = loop.getTangentAt(i / 33); const b = mesh(beadG, i % 11 ? beadM : brass, root, p.x, p.y, p.z); b.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), q); } mesh(keep(new TubeGeometry(loop, 60, 0.005, 5, true)), brass, root);
  const halo = new Sprite(keep(new SpriteMaterial({ map: keep(createGlowTexture()), color: 0xffc469, transparent: true, opacity: 0.20, depthWrite: false, blending: AdditiveBlending }))); halo.scale.set(4.6, 4.4, 1); halo.position.set(0, 1.2, -0.9); halo.renderOrder = -1; scene.add(halo);

  /* ---- 7araka ---- */
  let data: Lou7Data | null = null, gone = false, turns = 0, goal = 0, lastFace = 0, vw = 1, seen = 0, asked = ["", ""], shadow = true; const yaw: Spring = { x: -0.5, v: 0 }, P = new Vector3(), Q = new Vector3(), ray = new Raycaster(), V2 = new Vector2(), rest = { p: new Vector3(0.93, 0.055, 0.765), r: [0.14, -0.3, 0.26] };
  const put = (i: number, page: Page) => { const s = sides[i]; if (gone) { page.tex.dispose(); return; } s.next?.tex.dispose(); s.next = page; if (s.phase !== "wash") { s.phase = s.page ? "wash" : "write"; s.t = 0; if (!s.page) take(s); } wake(0.5); };
  const take = (s: (typeof sides)[0]) => { if (!s.next) return; s.page?.tex.dispose(); s.page = s.next; s.next = null; s.u.uInk.value = s.page.tex; s.u.uWrite.value = 0; s.u.uWash.value = 0; };
  /** L-wejh s-7i7 (9rib l l-angle li 7na fih) */
  const aim = (face: number) => { let n = Math.round(yaw.x / Math.PI); if (Math.abs(n % 2) !== face) n += yaw.x / Math.PI > n ? 1 : -1; goal = n * Math.PI; };
  const frame = (dt: number, _t: number, hand: TableHand): boolean => {
    let busy = seen < 1.2; seen += dt; const before = yaw.x;
    if (hand.down) { const d = (hand.dx / Math.max(1, vw)) * 4.2; yaw.x += d; turns = d / Math.max(dt, 0.008); goal = yaw.x; busy = true; } else { if (turns) { const n = Math.round((yaw.x + clamp(turns * 0.22, -2.4, 2.4)) / Math.PI), face = Math.abs(n % 2); goal = n * Math.PI; yaw.v = clamp(turns, -9, 9); turns = 0; if (face !== lastFace) { lastFace = face; emit("face", face); } } busy = spring(yaw, goal, 30, 8.4, dt) || busy; }
    tab.rotation.y = yaw.x + hand.lookX * 0.13; tab.rotation.x = -hand.lookY * 0.03; tab.position.y = FACE_Y; root.rotation.y = hand.lookX * 0.05; if (Math.abs(yaw.x - before) > 1e-4) shadow = true;
    let tip: Vector3 | null = null;
    sides.forEach((s, i) => {
      if (s.phase === "wash") { s.t += dt / 1.7; s.u.uWash.value = clamp(s.t); busy = true; if (s.t >= 1) { take(s); s.phase = "write"; s.t = 0; } }
      else if (s.phase === "write" && s.page) { busy = true; const front = Math.abs(((yaw.x / Math.PI) % 2 + 2) % 2 - (i ? 1 : 0)) < 0.4 || (!i && ((yaw.x / Math.PI) % 2 + 2) % 2 > 1.6); if (front && seen > 0.7) s.t += dt / clamp(s.page.rows.length * 0.62, 1.6, 6.4); else if (!front) s.t = Math.max(s.t, 0); if (!front && i !== lastFace) busy = seen < 1.2; s.u.uWrite.value = clamp(s.t);
        if (front && s.t > 0 && s.t < 1) { const r = s.page.rows.find((x) => s.t <= x.t1 + 0.002) ?? s.page.rows[s.page.rows.length - 1], q = clamp((s.t - r.t0) / Math.max(1e-4, r.t1 - r.t0)), x = mix(r.x1, r.x0, q) / CW, y = 1 - (r.y - 34 + Math.sin(s.t * 420) * 9) / CH; tip = P.set((x - 0.5) * FW * (i ? -1 : 1), y * FH + 0.05, (i ? -1 : 1) * (D / 2 + 0.03)); }
        if (s.t >= 1) { s.u.uWrite.value = 1; s.phase = "idle"; } }
      const sp = !i && data?.play ? s.page?.spans.get(data.play) : undefined; s.u.uSpan.value.set(sp ? sp[0] : -1, sp ? sp[1] : -1);
    });
    tab.updateMatrixWorld(); const to = tip ? root.worldToLocal(tab.localToWorld(tip)) : Q.copy(rest.p), k = tip ? 15 : 5, far = pen.position.distanceTo(to); pen.position.set(damp(pen.position.x, to.x, k, dt), damp(pen.position.y, to.y, k, dt), damp(pen.position.z, to.z + (tip ? 0 : Math.min(0.5, far) * 0.4), k, dt)); const g = tip ? [0.95, 0, -0.62] : rest.r; pen.rotation.set(damp(pen.rotation.x, g[0], 7, dt), damp(pen.rotation.y, g[1], 7, dt), damp(pen.rotation.z, g[2], 7, dt)); if (far > 0.004) { busy = true; shadow = true; }
    if (seen < 1.2) { const e = ease(seen / 1.0); tab.position.y = FACE_Y + (1 - e) * 0.5; shadow = true; } if (shadow) { renderer.shadowMap.needsUpdate = true; shadow = false; }
    return busy;
  };
  const pick = (x: number, y: number): [string, number] | null => { ray.setFromCamera(V2.set(x, y), cam); return ray.intersectObject(tab, true).length ? ["lou7", lastFace] : null; };
  const piece: TablePiece<Lou7Data> = {
    scene, cam, frame, pick,
    set: (d) => {
      const was = data; data = d; if (!was || was.face !== d.face) { lastFace = d.face; aim(d.face); }
      const a = d.front ? `${d.front.surah}:${d.front.from}-${d.front.to}` : "none", b = JSON.stringify([d.back, d.more, d.title]);
      if (asked[0] !== a) { asked = [a, asked[1]]; void lessonPage(d.front ?? { surah: 54, from: 17, to: 17 }, aniso).then((p) => { if (asked[0] === a) put(0, p); else p.tex.dispose(); }, () => { if (asked[0] === a) asked[0] = ""; }); }
      if (asked[1] !== b) { asked = [asked[0], b]; put(1, reviewPage(d, aniso)); }
    },
    size: (w, h) => { vw = w; cam.aspect = w / h; const slim = w / h < 0.86, T = H + (slim ? 0.60 : 0.70), B = slim ? -0.30 : -0.60, vf = Math.tan((cam.fov * Math.PI) / 360), hh = (T - B) / 2, dist = Math.max(hh / vf, (slim ? 0.98 : 1.34) / (vf * cam.aspect)) + (slim ? 0.25 : 0.75), my = (T + B) / 2; cam.position.set(0, my + (slim ? 0.42 : 0.62), dist); cam.lookAt(0, my - 0.02, 0); cam.updateProjectionMatrix(); },
    dispose: () => { gone = true; sides.forEach((s) => { s.page?.tex.dispose(); s.next?.tex.dispose(); }); bin.forEach((x) => x.dispose()); env.dispose(); },
  };
  return piece;
};
