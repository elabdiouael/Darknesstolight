// "L-lou7" (page Hifd): lou7a d l-msid b jouj wjouh, b7al f l-m3mmerat: wejh fih dars l-yawm mektoub b s-smagh, w l-wejh l-akhor fih l-mouraja3a.
//  - L-9lem kay-kteb s-ster b ster mli kat-bda. Mli d-dars kay-tbeddel, l-lou7 kay-t-mehha b l-ma w kay-t-3awd y-t-kteb.
//  - Yed / sba3: jerr -> l-lou7 kay-dour l l-wejh l-akhor. Aya li kat-t-sem3 kat-dwi.
//  - Kolchi mn Blender: khcheb mn9och, zellij, n7as, dwaya. D-dow m7soub men 9bel jouj merrat (l-lou7 m9abel / dayer) w kan-khelltohom m3a d-doura: bla shadow map.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, CustomBlending, DirectionalLight, DoubleSide, Group, Material, Mesh, MeshStandardMaterial, Object3D, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShaderMaterial,
  Sprite, SpriteMaterial, Texture, Vector2, Vector3, Vector4,
} from "three";
import { fetchChapter } from "@/services/quran/quranText";
import { toArabicDigits } from "@/lib/quran";
import { wordsOf } from "@/lib/mushafPaint";
import { createGlowTexture } from "./nour3d";
import { C2D, sheet, star8 } from "./khcheb";
import { Bake, EMBOSS, LitExtra, NORMAL, TILE, brassOf, forget, geoOf, litKit, model, photo, room, settle, texOf, woodOf } from "./dow";
import { Spring, clamp, damp, ease, fontsReady, mix, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface Lesson { surah: number; from: number; to: number }
export interface Lou7Data { /** d-dars (null = walo) */ front: Lesson | null; /** l-mouraja3a: smiya + ra9m l-ayat, w l-lon (0 mzyan .. 2 khassou khedma) */ back: { text: string; tone: number }[]; more: number; /** l-wejh li khtar l-user */ face: 0 | 1; /** l-aya li kat-t-sem3 (0 = walo) */ play: number; title: string }

const H = 2.06, D = 0.078, FW = 1.52, FH = 1.96, TT = -0.19, CW = 1080, CH = 1374, PADX = 122, TOP = 190, BOT = 130, MAXR = 32;
interface Row { lh: number; x0: number; x1: number; y: number; t0: number; t1: number }
interface Page { tex: Texture; rows: Row[]; spans: Map<number, [number, number]>; /** y0, l-3olow d s-ster, ch7al, jouj l-we9t */ grid: Vector4 }

/** L-7ber: R = s-smagh, G = l-7ber l-mlewwen (ar9am l-ayat, 3onwan). We9t l-ktaba kay-t-7seb f sh-shader mn s-stoura */
const inkSheet = (aniso: number, frac: number, draw: (c: C2D) => { rows: Row[]; spans?: Map<number, [number, number]> }): Page => {
  let info: ReturnType<typeof draw> = { rows: [] }; const tex = sheet(CW, CH, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, CW, CH); c.globalCompositeOperation = "lighter"; info = draw(c); }, { duo: true, aniso }), r = info.rows, lh = r.length > 1 ? r[1].y - r[0].y : r[0]?.lh ?? 1;
  return { tex, rows: r, spans: info.spans ?? new Map(), grid: new Vector4(r.length ? r[0].y - lh : 0, lh, r.length, frac) };
};

const lessonPage = async (l: Lesson, aniso: number): Promise<Page> => {
  const ch = await fetchChapter(l.surah, "ar"), verses = ch.verses.slice(l.from - 1, l.to), cv = document.createElement("canvas").getContext("2d")!, FW = CW - 2 * PADX, FH = CH - TOP - BOT, LH = 2.02;
  type W_ = { s: string; ayah: number; mark: boolean; w: number }; const all: W_[] = verses.flatMap((v) => [...wordsOf(v.text).map((s) => ({ s, ayah: v.id, mark: false, w: 0 })), { s: `\u06DD${toArabicDigits(v.id)}`, ayah: v.id, mark: true, w: 0 }]);
  cv.font = '100px "Amiri Quran", "Amiri", serif'; cv.direction = "rtl"; all.forEach((x) => { x.w = cv.measureText(x.s).width / 100; });
  const wrap = (words: W_[], px: number) => { const out: W_[][] = [[]]; let x = 0; for (const wd of words) { const n = wd.w * px; if (out[out.length - 1].length && x + n > FW) { out.push([]); x = 0; } out[out.length - 1].push(wd); x += n + px * 0.24; } return out; };
  let words = all, px = 92, lines = wrap(words, px); while (lines.length * px * LH > FH && px > 46) { px -= 1.5; lines = wrap(words, px); }
  let more = false; while (lines.length * px * LH > FH - (more ? px : 0)) { const last = words[words.length - 1].ayah, cut = words.filter((x) => x.ayah !== last); if (!cut.length) { if (px <= 22) break; px -= 1.5; lines = wrap(words, px); continue; } more = true; words = cut; lines = wrap(words, px); } // dars twil: ayat kamlin ghir, 3emmerna ma n-9et3o aya
  return inkSheet(aniso, 0.96, (c) => {
    const lh = Math.min(px * 2.5, (FH - (more ? px : 0)) / lines.length), y0 = TOP + (FH - lines.length * lh) / 2, rows: Row[] = lines.map((ln, i) => { const w = ln.reduce((s, x) => s + x.w * px, 0) + (ln.length - 1) * px * 0.24, full = i < lines.length - 1 && w > FW * 0.72, half = full ? FW / 2 : w / 2; return { lh, x0: CW / 2 - half, x1: CW / 2 + half, y: y0 + (i + 1) * lh, t0: i / lines.length, t1: (i + 0.96) / lines.length }; }), spans = new Map<number, [number, number]>();
    c.font = `${px}px "Amiri Quran", "Amiri", serif`; c.direction = "rtl"; c.textAlign = "right"; c.textBaseline = "alphabetic";
    lines.forEach((ln, i) => { const r = rows[i], sum = ln.reduce((s, x) => s + x.w * px, 0), gap = ln.length > 1 ? (r.x1 - r.x0 - sum) / (ln.length - 1) : 0; let x = r.x1; for (const wd of ln) { const at = (q: number) => mix(r.t0, r.t1, clamp((r.x1 - q) / Math.max(1, r.x1 - r.x0))), a = at(x), b = at(x - wd.w * px), sp = spans.get(wd.ayah); spans.set(wd.ayah, sp ? [sp[0], b] : [a, b]); c.fillStyle = wd.mark ? "#0f0" : "#f00"; c.strokeStyle = c.fillStyle; c.lineWidth = px * (wd.mark ? 0.012 : 0.026); c.lineJoin = "round"; c.strokeText(wd.s, x, r.y - lh * 0.40); c.fillText(wd.s, x, r.y - lh * 0.40); x -= wd.w * px + gap; } });
    c.fillStyle = "#0f0"; c.textAlign = "center"; if (more) c.fillText("…", CW / 2, CH - BOT + 4); c.font = '700 50px "Amiri", serif'; c.fillText(`${ch.name.startsWith("سورة") ? "" : "سورة "}${ch.name}`, CW / 2, 164); return { rows, spans };
  });
};
const reviewPage = (d: Lou7Data, aniso: number) => inkSheet(aniso, 0.9, (c) => {
  const n = d.back.length + (d.more ? 1 : 0), FH = CH - TOP - BOT - 40, lh = Math.min(132, FH / Math.max(1, n)), y0 = TOP + 50 + Math.max(0, (FH - n * lh) / 2) * 0.55, rows: Row[] = []; for (let i = 0; i < n; i++) rows.push({ lh, x0: PADX + 20, x1: CW - PADX - 20, y: y0 + (i + 1) * lh, t0: i / n, t1: (i + 0.9) / n });
  c.direction = "rtl"; c.textBaseline = "alphabetic"; const px = Math.min(62, lh * 0.56);
  d.back.forEach((b, i) => { const r = rows[i], y = r.y - lh * 0.34; c.font = `700 ${px}px "Amiri", serif`; c.textAlign = "right"; c.fillStyle = "#f00"; c.fillText(b.text, r.x1 - 62, y); c.fillStyle = "#0f0"; star8(c, r.x1 - 16, y - px * 0.28, b.tone === 2 ? 21 : 16); if (b.tone) c.fill(); else { c.lineWidth = 5; c.strokeStyle = "#0f0"; c.stroke(); } c.strokeStyle = "rgba(255, 0, 0, 0.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(r.x0, r.y - lh * 0.02); c.lineTo(r.x1, r.y - lh * 0.02); c.stroke(); });
  if (d.more) { c.fillStyle = "#f00"; c.textAlign = "center"; c.font = `700 ${px * 0.8}px "Amiri", serif`; c.fillText(`+ ${toArabicDigits(d.more)}`, CW / 2, rows[n - 1].y - lh * 0.34); } c.fillStyle = "#0f0"; c.textAlign = "center"; c.font = '700 52px "Amiri", serif'; c.fillText(d.title, CW / 2, 176); return { rows };
});

/** Dwaya d Fas: byed b n9ich zre9 w khder */
const JAR = [0.775, 0.585], potPaint = (c: C2D) => {
  const w = 1024, h = 256, n = 6, s = w / n, line = (y: number, l: number, col: string) => { c.strokeStyle = col; c.lineWidth = l; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }, B = "#143f86", G = "#0f6a4b", O = "#d59a35"; c.fillStyle = "#f1e8d3"; c.fillRect(0, 0, w, h);
  c.fillStyle = B; c.fillRect(0, 0, w, 12); line(20, 3, B); line(66, 4, B); line(74, 2, G); line(212, 4, B); line(204, 2, G); line(236, 9, B);
  for (let i = 0; i < 32; i++) { const x = (i + 0.5) * 32; c.fillStyle = i % 2 ? G : B; c.save(); c.translate(x, 43); c.rotate(Math.PI / 4); c.fillRect(-7, -7, 14, 14); c.fillStyle = "#f1e8d3"; c.fillRect(-2.5, -2.5, 5, 5); c.restore(); c.fillStyle = B; c.beginPath(); c.arc(x, 224, 3.4, 0, 7); c.fill(); }
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * s, y = 139; c.strokeStyle = B; c.lineWidth = 6; star8(c, x, y, 58); c.stroke(); c.fillStyle = G; star8(c, x, y, 44); c.fill(); c.fillStyle = "#f1e8d3"; star8(c, x, y, 31); c.fill(); c.fillStyle = B; star8(c, x, y, 23); c.fill(); c.fillStyle = O; star8(c, x, y, 10); c.fill();
    for (const e of i ? [x + s / 2] : [x + s / 2, 0]) { c.fillStyle = B; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(e, y + q * 12); c.quadraticCurveTo(e + 24, y + q * 32, e, y + q * 58); c.quadraticCurveTo(e - 24, y + q * 32, e, y + q * 12); c.fill(); } c.fillStyle = O; c.beginPath(); c.arc(e, y, 7, 0, 7); c.fill(); } }
};
/** S-selsal d z-jouj wjouh rah f geometrie we7da: n-9esmoha b l-index (l-attributs m-charkin) */
const halves = (g: BufferGeometry) => { const p = g.attributes.position, ix = g.index!, a: number[] = [], b: number[] = []; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; (p.getZ(t[0]) > 0 ? a : b).push(...t); } return [a, b].map((l) => { const o = new BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) o.setAttribute(k, v); o.setIndex(l); return o; }); };

const LIGHT = /* glsl */ `uniform float uTurn; vec3 dow(vec3 k) { return k.r * k.r * 2.6 * vec3(1.0, 0.845, 0.68) * 0.80; }`;
const CLAY_HEAD = /* glsl */ `varying vec2 vF; uniform sampler2D uInk; uniform float uWrite, uWash; uniform vec2 uSpan; uniform vec3 uPen; uniform vec4 uGrid; uniform vec2 uX[${MAXR}]; float wet_, ink_;
  float n2_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.9, 78.2)), dot(i + vec2(1.0, 0.0), vec2(12.9, 78.2)), dot(i + vec2(0.0, 1.0), vec2(12.9, 78.2)), dot(i + 1.0, vec2(12.9, 78.2)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float when_(vec2 f) { float y = (1.0 - f.y) * ${CH}.0 - uGrid.x; if (y < 0.0 || uGrid.z < 0.5) return 0.0; float i = min(floor(y / uGrid.y), uGrid.z - 1.0); vec2 e = uX[int(i)]; return (i + uGrid.w * clamp((e.y - f.x * ${CW}.0) / max(1.0, e.y - e.x), 0.0, 1.0)) / uGrid.z; }`;
const CLAY = /* glsl */ `{ // L-ma kay-hbet mn l-fo9: l-7ber kay-siyel w kay-dbal
  float front = uWash * 1.5 - (1.0 - vF.y) - 0.16 * n2_(vF * vec2(14.0, 2.0)), run = smoothstep(0.0, 0.45, front); wet_ = smoothstep(0.0, 0.05, front) * (1.0 - smoothstep(0.82, 1.0, uWash));
  vec2 q = vF + vec2(0.012 * (n2_(vF * 40.0) - 0.5), 0.10 + 0.05 * n2_(vec2(vF.x * 60.0, 1.0))) * run; vec2 k = texture2D(uInk, q).rg; float gone = 1.0 - smoothstep(0.1, 0.9, run), g = when_(vF), on = smoothstep(g - 0.002, g + 0.004, uWrite * 1.02), fresh = exp(-max(uWrite * 1.02 - g, 0.0) * 14.0) * step(uWrite, 0.999);
  ink_ = k.r * on * gone; float hue = k.g * on * gone; vec3 smagh = mix(vec3(0.030, 0.012, 0.005), vec3(0.085, 0.034, 0.010), n2_(vF * 90.0));
  float say = uSpan.x < 0.0 ? 0.0 : smoothstep(uSpan.x - 0.003, uSpan.x + 0.001, g) * (1.0 - smoothstep(uSpan.y - 0.001, uSpan.y + 0.003, g));
  vec2 p = (vF - uPen.xy) * vec2(${FW}, ${FH}); float al = dot(p, vec2(0.999, 0.032)), wd = 0.011 + 0.075 * max(al, 0.0), pen = uPen.z * smoothstep(-0.012, 0.004, al) * (1.0 - smoothstep(0.10, 0.62, al)) * (1.0 - smoothstep(wd * 0.35, wd * 1.25, abs(dot(p, vec2(-0.032, 0.999)))));
  diffuseColor.rgb *= vec3(1.0, 0.965, 0.92); diffuseColor.rgb *= 1.0 - 0.34 * max(-wear_, 0.0); diffuseColor.rgb *= 1.0 - 0.38 * wet_; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 0.84, 0.38), say * 0.80 * step(0.10, vF.x) * step(vF.x, 0.90));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(smagh, vec3(0.012, 0.13, 0.075), say * 0.5), ink_ * (0.94 + 0.06 * n2_(vF * 150.0))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.050, 0.018), hue * 0.95); diffuseColor.rgb *= 1.0 - 0.46 * pen; wet_ = max(wet_, max(ink_ * 0.40, ink_ * fresh)); }`;
/** Zellij: 0 = byed, 1 = khder, 2 = zre9, 3 = 3sli, 7 = l-jir */
const GLAZE = /* glsl */ `float c_ = floor(vTone * 8.0), r_ = fract(vTone * 8.0); vec3 z_ = c_ < 0.5 ? vec3(0.62, 0.57, 0.44) : c_ < 1.5 ? vec3(0.006, 0.120, 0.060) : c_ < 2.5 ? vec3(0.010, 0.050, 0.175) : c_ < 3.5 ? vec3(0.48, 0.225, 0.035) : vec3(0.16, 0.13, 0.09); diffuseColor.rgb = z_ * (0.72 + 0.56 * r_) * (1.0 - 0.45 * max(-wear_, 0.0)) + vec3(0.05, 0.04, 0.03) * max(wear_, 0.0);`;

export const makeLou7: TableMake<Lou7Data> = async ({ renderer, lite, wake, emit }) => {
  const names = ["ldow-b.webp", "ldow-t.webp", "ldell.webp", "khcheb.webp", "khcheb-n.webp", "selsal.webp", "bit.webp"];
  const [pics, glb] = await Promise.all([Promise.all(names.map(photo)), model("lou7.glb"), fontsReady([['60px "Amiri Quran"', "وَلَقَدۡ يَسَّرۡنَا"], ['700 60px "Amiri"', "سورة ٠١٢"]])]);
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 0.5, 40), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }, aniso = Math.min(lite ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), root = new Group(); scene.add(root); renderer.toneMappingExposure = 0.80; renderer.shadowMap.enabled = false;
  const load = texOf(keep, aniso), tex = (i: number, o: { srgb?: boolean; tile?: number } = {}) => load(pics[i], o); room(renderer, scene, pics[6], keep); const key = new DirectionalLight(0xffdcae, 1.5); key.position.set(-3.0, 3.7, 5.6); scene.add(key);

  // ---- D-dow d kol 7aja: li kat-dour (l-lou7, l-kersi) w li tabta (t-tabla)
  const kit = (baked: Texture, u: { value: number }) => { const lit = litKit({ uniforms: { uTurn: u }, light: LIGHT, baked, keep, direct: "*= o * 0.85" }); return (m: MeshStandardMaterial, from: Bake, x: LitExtra = {}) => { const k = from === "map" ? "texture2D(uBake, vLm)" : "vBk"; return lit(m, from, from === "flat" ? x : { ...x, read: `vec3(mix(${k}.r, ${k}.g, uTurn), 0.0, ${k}.b)` }); }; };
  const spin = { value: 0 }, quarter = { value: 0 }, litB = kit(tex(0), spin), litT = kit(tex(1), quarter), geo = geoOf(glb, keep), put = (n: string, m: Material, p: Object3D) => { const { g, m: at } = geo(n), o = new Mesh(g, m); o.applyMatrix4(at); p.add(o); return o; };
  const wmap = tex(3, { srgb: true, tile: TILE }), wnor = tex(4, { tile: TILE }), woodB = woodOf(litB, wmap, wnor), woodT = woodOf(litT, wmap, wnor), brassB = brassOf(litB), brassT = brassOf(litT), silk = (l: typeof litB) => l(new MeshStandardMaterial({ color: new Color(0.004, 0.115, 0.055), roughness: 0.55 }), "vert", { body: "diffuseColor.rgb *= 0.75 + 0.9 * max(wear_, 0.0) + 0.25 * (1.0 + min(wear_, 0.0));" });
  const tab = new Group(), cradle = new Group(); root.add(tab, cradle); put("bwood", woodB("map"), tab); { const carved = woodB("vert"); put("bcarv", carved, tab); put("cwood", carved, cradle); } put("bbrass", brassB, tab); put("cbrass", brassB, cradle); put("bsilk", silk(litB), tab);
  put("twood", woodT("map"), root); put("tcarv", woodT("vert"), root); put("tbrass", brassT, root); put("pbrass", brassT, root); put("psilk", silk(litT), root);
  const tone = { head: "varying float vTone;", vert: "vTone = aBake.a;" };
  put("ttile", litT(new MeshStandardMaterial(), "vert", { ...tone, body: GLAZE, rough: "c_ > 6.5 ? 0.95 : 0.10 + 0.16 * r_ + 0.3 * max(-wear_, 0.0)" }), root);
  put("pbead", litT(new MeshStandardMaterial({ color: new Color(0.115, 0.022, 0.010), roughness: 0.20 }), "vert", { body: "diffuseColor.rgb *= 1.0 + 0.4 * wear_;" }), root);
  put("pcup", litT(new MeshStandardMaterial({ side: DoubleSide }), "vert", { ...tone, body: "bool chalk_ = vTone > 0.5; diffuseColor.rgb = (chalk_ ? vec3(0.60, 0.50, 0.33) : vec3(0.60, 0.57, 0.48)) * (1.0 + 0.35 * min(wear_, 0.0));", rough: "chalk_ ? 0.95 : 0.16" }), root);
  const pot = keep(sheet(1024, 256, potPaint, { aniso })); put("pjar", litT(new MeshStandardMaterial(), "vert", { head: "varying float vTone; varying vec2 vRaw; uniform sampler2D uPot;", vert: "vTone = aBake.a; vRaw = uv;", uniforms: { uPot: { value: pot } }, body: "diffuseColor.rgb = vTone < 0.5 ? vec3(0.004, 0.002, 0.001) : texture2D(uPot, vRaw).rgb * vec3(0.92, 0.90, 0.84) * (1.0 + 0.4 * min(wear_, 0.0));", rough: "vTone < 0.5 ? 0.04 : 0.13" }), root);

  // ---- Jouj wjouh d s-selsal (geometrie we7da, b l-uv d kol wejh)
  const blank = keep(sheet(4, 4, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 4, 4); }, { duo: true })), clayTex = tex(5, { srgb: true }), { g: skin, m: skinAt } = geo("bclay"); settle(skin, skinAt); const [sideA, sideB] = halves(skin); keep(sideA); keep(sideB);
  const sides = [0, 1].map((i) => {
    const u = { uInk: { value: blank as Texture }, uWrite: { value: 0 }, uWash: { value: 0 }, uSpan: { value: new Vector2(-1, -1) }, uPen: { value: new Vector3() }, uGrid: { value: new Vector4() }, uX: { value: Array.from({ length: MAXR }, () => new Vector2()) } };
    tab.add(new Mesh(i ? sideB : sideA, litB(new MeshStandardMaterial({ map: clayTex, normalMap: clayTex, normalScale: new Vector2(0, 0) }), "vert", { head: CLAY_HEAD, vert: "vF = uv;", uniforms: u, body: CLAY, rough: "mix(0.86, 0.20, wet_)", normal: NORMAL(`${EMBOSS("map", "vF", "vec2(1.0 / 832.0, 1.0 / 1072.0)", "0.9")} if (uWash < 0.001) ${EMBOSS("uInk", "vF", `vec2(1.2 / ${CW}.0, 1.2 / ${CH}.0)`, "0.22 * ink_")}`) })));
    return { u, page: null as Page | null, next: null as Page | null, phase: "idle" as "idle" | "wash" | "write", t: 0 };
  });

  // ---- L-9lem d l-9seb
  const { g: reed, m: reedAt } = geo("pen"); settle(reed, reedAt); const reedM = litT(new MeshStandardMaterial({ normalMap: wnor, normalScale: new Vector2(0, 0) }), "flat", { head: "varying vec3 vAtP;", vert: "vAtP = position;", body: /* glsl */ `float y_ = vAtP.y, f_ = texture2D(normalMap, vec2(atan(vAtP.x, vAtP.z) * 0.35, y_ * 0.25)).b, nd_ = exp(-pow((y_ - 0.315) * 110.0, 2.0)) + exp(-pow((y_ - 0.645) * 110.0, 2.0)); vec3 c = mix(vec3(0.30, 0.145, 0.036), vec3(0.62, 0.38, 0.13), f_) * (0.82 + 0.3 * sin(y_ * 9.0 + 1.0) * 0.4); c = mix(c, vec3(0.12, 0.05, 0.014), clamp(nd_, 0.0, 1.0) * 0.7); c = mix(vec3(0.62, 0.45, 0.22), c, smoothstep(0.075, 0.120, y_)); c = mix(vec3(0.010, 0.005, 0.003), c, smoothstep(0.030, 0.052, y_ + 0.012 * f_)); diffuseColor.rgb = c;`, rough: "mix(0.30, 0.46, f_)" });
  const pen = new Mesh(reed, reedM), spare = new Mesh(reed, reedM); spare.position.set(JAR[0] - 0.03, TT + 0.06, JAR[1] - 0.02); spare.rotation.set(0.10, 0, -0.07); root.add(pen, spare);
  const floor = new Mesh(keep(new PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2)), keep(new ShaderMaterial({ transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, uniforms: { uT: { value: tex(2) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D uT; varying vec2 vUv; void main() { float s = texture2D(uT, vUv).r * smoothstep(1.0, 0.45, length(vUv * 2.0 - 1.0)); gl_FragColor = vec4(vec3(0.0), s * 0.8); }" }))); floor.position.y = -0.555; floor.renderOrder = -2; scene.add(floor);
  const halo = new Sprite(keep(new SpriteMaterial({ map: keep(createGlowTexture()), color: 0xffc469, transparent: true, opacity: 0.16, depthWrite: false, blending: AdditiveBlending }))); halo.scale.set(4.6, 4.4, 1); halo.position.set(0, 1.3, -0.95); halo.renderOrder = -3; scene.add(halo);
  const target = new Mesh(keep(new BoxGeometry(1.64, 2.80, 0.12).translate(0, 1.31, 0))); target.visible = false; tab.add(target); // ghir l l-lemsa

  /* ---- 7araka ---- */
  let data: Lou7Data | null = null, gone = false, turns = 0, goal = 0, lastFace = 0, vw = 1, seen = 0, asked = ["", ""]; const yaw: Spring = { x: -0.5, v: 0 }, P = new Vector3(), Q = new Vector3(), Q2 = new Vector3(), P0 = new Vector3(9, 9, 9), ray = new Raycaster(), V2 = new Vector2(), rest = { p: new Vector3(JAR[0] - 0.045, TT + 0.06, JAR[1] + 0.022), r: [-0.04, 0.4, -0.36] };
  const place = (i: number, page: Page) => { const s = sides[i]; if (gone) { page.tex.dispose(); return; } s.next?.tex.dispose(); s.next = page; if (s.phase !== "wash") { s.phase = s.page ? "wash" : "write"; s.t = 0; if (!s.page) take(s); } wake(0.5); };
  const take = (s: (typeof sides)[0]) => { if (!s.next) return; s.page?.tex.dispose(); s.page = s.next; s.next = null; s.u.uInk.value = s.page.tex; s.u.uGrid.value.copy(s.page.grid); s.page.rows.slice(0, MAXR).forEach((r, i) => s.u.uX.value[i].set(r.x0, r.x1)); s.u.uWrite.value = 0; s.u.uWash.value = 0; };
  /** L-wejh s-7i7 (9rib l l-angle li 7na fih) */
  const aim = (face: number) => { let n = Math.round(yaw.x / Math.PI); if (Math.abs(n % 2) !== face) n += yaw.x / Math.PI > n ? 1 : -1; goal = n * Math.PI; };
  const frame = (dt: number, _t: number, hand: TableHand): boolean => {
    let busy = seen < 1.2; seen += dt;
    if (hand.down) { const d = (hand.dx / Math.max(1, vw)) * 4.2; yaw.x += d; turns = d / Math.max(dt, 0.008); goal = yaw.x; busy = true; } else { if (turns) { const n = Math.round((yaw.x + clamp(turns * 0.22, -2.4, 2.4)) / Math.PI), face = Math.abs(n % 2); goal = n * Math.PI; yaw.v = clamp(turns, -9, 9); turns = 0; if (face !== lastFace) { lastFace = face; emit("face", face); } } busy = spring(yaw, goal, 30, 8.4, dt) || busy; }
    tab.rotation.y = yaw.x + hand.lookX * 0.13; cradle.rotation.y = tab.rotation.y; tab.position.y = 0; root.rotation.y = hand.lookX * 0.06; { const a = tab.rotation.y; spin.value = (1 - Math.cos(a)) / 2; quarter.value = Math.sin(a) ** 2; }
    let tip: Vector3 | null = null; const near = clamp(1 - Math.max(0, P0.distanceTo(pen.position) - 0.02) / 0.25);
    sides.forEach((s, i) => {
      s.u.uPen.value.z = 0;
      if (s.phase === "wash") { s.t += dt / 1.7; s.u.uWash.value = clamp(s.t); busy = true; if (s.t >= 1) { take(s); s.phase = "write"; s.t = 0; } }
      else if (s.phase === "write" && s.page) { busy = true; const front = Math.abs(((yaw.x / Math.PI) % 2 + 2) % 2 - (i ? 1 : 0)) < 0.4 || (!i && ((yaw.x / Math.PI) % 2 + 2) % 2 > 1.6); if (front && seen > 0.7) s.t += dt / clamp(s.page.rows.length * 0.62, 1.6, 6.4); else if (!front) s.t = Math.max(s.t, 0); if (!front && i !== lastFace) busy = seen < 1.2; s.u.uWrite.value = clamp(s.t);
        if (front && s.t > 0 && s.t < 1) { const r = s.page.rows.find((x) => s.t <= x.t1 + 0.002) ?? s.page.rows[s.page.rows.length - 1], q = clamp((s.t - r.t0) / Math.max(1e-4, r.t1 - r.t0)), x = mix(r.x1, r.x0, q) / CW, y = 1 - (r.y - 34 + Math.sin(s.t * 420) * 9) / CH; tip = P.set((x - 0.5) * FW * (i ? -1 : 1), y * FH + 0.05, (i ? -1 : 1) * (D / 2 + 0.010)); s.u.uPen.value.set(x, y, near); }
        if (s.t >= 1) { s.u.uWrite.value = 1; s.phase = "idle"; } }
      const sp = !i && data?.play ? s.page?.spans.get(data.play) : undefined; s.u.uSpan.value.set(sp ? sp[0] : -1, sp ? sp[1] : -1);
    });
    tab.updateMatrixWorld(); P0.copy(tip ? root.worldToLocal(tab.localToWorld(Q2.copy(tip))) : rest.p); const to = tip ? root.worldToLocal(tab.localToWorld(tip)) : Q.copy(rest.p), k = tip ? 15 : 5, far = pen.position.distanceTo(to); pen.position.set(damp(pen.position.x, to.x, k, dt), damp(pen.position.y, to.y, k, dt), damp(pen.position.z, to.z + (tip ? 0 : Math.min(0.5, far) * 0.4), k, dt)); const g = tip ? [0.95, 0, -0.62] : rest.r; pen.rotation.set(damp(pen.rotation.x, g[0], 7, dt), damp(pen.rotation.y, g[1], 7, dt), damp(pen.rotation.z, g[2], 7, dt)); if (far > 0.004) busy = true;
    if (seen < 1.2) { const e = ease(seen / 1.0); tab.position.y = (1 - e) * 0.5; }
    return busy;
  };
  const pick = (x: number, y: number): [string, number] | null => { ray.setFromCamera(V2.set(x, y), cam); return ray.intersectObject(target, false).length ? ["lou7", lastFace] : null; };
  const piece: TablePiece<Lou7Data> = {
    scene, cam, frame, pick, settled: () => forget(pics),
    set: (d) => {
      const was = data; data = d; if (!was || was.face !== d.face) { lastFace = d.face; aim(d.face); }
      const a = d.front ? `${d.front.surah}:${d.front.from}-${d.front.to}` : "none", b = JSON.stringify([d.back, d.more, d.title]);
      if (asked[0] !== a) { asked = [a, asked[1]]; void lessonPage(d.front ?? { surah: 54, from: 17, to: 17 }, aniso).then((p) => { if (asked[0] === a) place(0, p); else p.tex.dispose(); }, () => { if (asked[0] === a) asked[0] = ""; }); }
      if (asked[1] !== b) { asked = [asked[0], b]; place(1, reviewPage(d, aniso)); }
    },
    size: (w, h) => { vw = w; cam.aspect = w / h; const slim = w / h < 0.86, T = H + (slim ? 0.72 : 0.76), B = slim ? -0.55 : -0.64, vf = Math.tan((cam.fov * Math.PI) / 360), hh = (T - B) / 2, dist = Math.max(hh / vf, (slim ? 1.05 : 1.34) / (vf * cam.aspect)) + (slim ? 0.25 : 0.75), my = (T + B) / 2; cam.position.set(0, my + (slim ? 0.42 : 0.62), dist); cam.lookAt(0, my - 0.02, 0); cam.updateProjectionMatrix(); },
    dispose: () => { gone = true; sides.forEach((s) => { s.page?.tex.dispose(); s.next?.tex.dispose(); }); bin.forEach((x) => x.dispose()); },
  };
  return piece;
};
