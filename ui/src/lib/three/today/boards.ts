// Lwa7 l-msid: 3 lou7at d l-khcheb (b7al li kan-7efdo fihom), m-ktoubin b s-smegh: awwel l-ayat dyal kol soura li khass-ha mouraja3a.
import { BufferGeometry, CanvasTexture, Group, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector3 } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { getSurah, toArabicDigits } from "@/lib/quran";
import { openTanwin } from "@/lib/tanwin";
import { fetchChapter } from "@/services/quran/quranText";
import { Env, Hand, Make, Piece } from "../atelier";
import { settle } from "../dow";
import { Spring, WindowCamera, clamp, fontsReady, paint, spring } from "../kit";
import { pic, ready, yawmGlb } from "./assets";
import { BRASS_FRAG, SHADOW_FRAG, niche, toolbox } from "./studio";

export interface BoardsData { surahs: number[]; /** 0..1: blasst l-lwa7 f l-3ard */ at: number }
// Khcheb 7a9i9i (khcheb.webp), l-3roug m3a t-toul. Dell d l-lou7a li 9eddam 3la li mor-ha: uDim
const LIT = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform vec3 uL; uniform float uDim;
vec3 shine(vec3 c, vec3 n, vec3 V, float gloss, float p) { vec3 Ld = normalize(uL - vP), H = normalize(Ld + V); float lam = max(dot(n, Ld), 0.0); return (c * (0.26 + 1.15 * lam) + (vec3(1.0, 0.86, 0.62) * pow(max(dot(n, H), 0.0), p) + env(reflect(-V, n), 0.4) * (0.04 + 0.5 * pow(1.0 - max(dot(n, V), 0.0), 5.0))) * gloss) * uDim; }`;
const WOOD = LIT + /* glsl */ `uniform sampler2D uW, uWn; uniform float uSeed;
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec2 q = vec2(vO.y * 0.42 + uSeed, (vO.x + vO.z * 0.8) * 0.42 + uSeed * 0.37); vec3 k = texture2D(uWn, q).rgb; vec2 b = (k.xy * 2.0 - 1.0) * 0.55; vec3 c = pow(texture2D(uW, q).rgb, vec3(1.15)) * vec3(1.18, 1.02, 0.86);
  vec3 n = normalize(N + vec3(b.y, b.x, 0.0)); gl_FragColor = vec4(1.0 - exp(-shine(c, n, V, 0.42, 34.0) * 1.7), 1.0); }`;
/** S-selsal (tin bied) m-dhoun fo9 l-khcheb, w l-ktaba b s-smegh */
const CLAY = LIT + /* glsl */ `uniform sampler2D uInk, uS;
void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); vec2 f = vec2(vO.x + 0.5, (vO.y + 0.81) / 1.62); vec3 k = smoothstep(0.08, 0.62, texture2D(uInk, f).rgb), s = texture2D(uS, vUv).rgb; float e = 0.0016; vec2 b = vec2(texture2D(uS, vUv + vec2(e, 0.0)).g - texture2D(uS, vUv - vec2(e, 0.0)).g, texture2D(uS, vUv + vec2(0.0, e)).g - texture2D(uS, vUv - vec2(0.0, e)).g);
  float edge = min(min(vUv.x, 1.0 - vUv.x) * 0.84, min(vUv.y, 1.0 - vUv.y) * 1.27); vec3 c = s * vec3(1.28, 1.24, 1.16) * mix(0.55, 1.0, smoothstep(0.0, 0.035, edge)); c = mix(c, vec3(0.050, 0.020, 0.008), k.g * 0.95); c = mix(c, vec3(0.56, 0.34, 0.09), k.b * 0.9);
  vec3 n = normalize(N - vec3(b, 0.0) * 1.6); gl_FragColor = vec4(1.0 - exp(-shine(c, n, V, 0.06 + 0.30 * k.g, 20.0) * 1.45), 1.0); }`;
const HB = -0.81, HT = 0.52;

const boardsOf = (glb: GLTF): Make<BoardsData> => (env: Env): Piece<BoardsData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uL = { value: new Vector3() }, room = niche(T); scene.add(room.mesh);
  const probe = document.createElement("span"); probe.className = "quran-text"; probe.style.display = "none"; document.body.append(probe); const family = getComputedStyle(probe).fontFamily; probe.remove();
  const part = (n: string) => { const o = glb.scene.getObjectByName(n) as Mesh; o.updateMatrixWorld(true); const g = T.keep(o.geometry.clone()); settle(g, o.matrixWorld); return g; }, wood = part("ywood"), brass = part("ybrass"), clay = part("yclay");
  let data: BoardsData = { surahs: [], at: 0.3 }, w = 1, h = 1, S = 100, gone = false, key = "", job = 0; let inks: CanvasTexture[] = [];
  const TW = env.lite ? 300 : 440, TH = Math.round(TW * 1.62);
  // R = salsal, G = smegh, B = dhab
  const ink = (surah: number | undefined, verses: string[]) => paint(TW, TH, (c) => {
    const u = TW / 100, y = (v: number) => (1 - (v + 0.81) / 1.62) * TH, L = 7 * u, R = TW - 7 * u, top = y(HT - 0.06), bot = y(HB + 0.07); c.fillStyle = "#000"; c.fillRect(0, 0, TW, TH); c.globalCompositeOperation = "lighter";
    c.direction = "rtl"; c.textBaseline = "alphabetic"; c.strokeStyle = "#0f0";
    const lh = 13 * u; let ty = top + 21 * u; const rule = (yy: number) => { c.globalAlpha = 0.22; c.lineWidth = 0.25 * u; c.beginPath(); c.moveTo(L + 11 * u, yy); c.lineTo(R - 11 * u, yy); c.stroke(); c.globalAlpha = 1; };
    if (!surah) { for (; ty < bot - 11 * u; ty += lh) rule(ty); return; }
    c.fillStyle = "#0f0"; c.textAlign = "center"; c.font = `${10.5 * u}px ${family}`; c.fillText(getSurah(surah).ar, TW / 2, ty); c.fillStyle = "#00f"; c.fillRect(L + 22 * u, ty + 5.5 * u, R - L - 44 * u, 0.6 * u); ty += lh * 1.35;
    // Ayat KAMLIN bark: li ma kat-dkhol-ch kamla ma kat-t-ktebch
    let fs = 7.8 * u; const width = R - L - 21 * u, wrap = (t: string) => { c.font = `${fs}px ${family}`; const lines: string[] = []; let line = ""; for (const wd of t.split(" ")) { const n = line ? `${line} ${wd}` : wd; if (line && c.measureText(n).width > width) { lines.push(line); line = wd; } else line = n; } lines.push(line); return lines; };
    const room_ = () => Math.floor((bot - 13 * u - ty) / (fs * 1.75)) + 1; let text = ""; for (const [i, v] of verses.entries()) { const n = `${text && `${text} `}${v}\u00a0\u06DD${toArabicDigits(i + 1)}`; if (wrap(n).length > room_()) break; text = n; }
    if (!text && verses[0]) for (fs = 6.8 * u; fs > 3.6 * u; fs -= 0.5 * u) if (wrap(verses[0]).length <= room_()) { text = verses[0]; break; }
    c.fillStyle = "#0f0"; if (text) wrap(text).forEach((l) => { c.fillText(l, TW / 2, ty); ty += fs * 1.75; }); else for (; ty < bot - 11 * u; ty += lh) rule(ty);
  }, 4);
  const metal = T.mat(BRASS_FRAG, { uL, uE: { value: 0.9 }, uHot: { value: 0 } });
  const board = (seed: number) => {
    const g = new Group(), uInk = { value: null as CanvasTexture | null }, uDim = { value: 1 }, add = (p: BufferGeometry, m: ShaderMaterial) => { const x = new Mesh(p, m); x.frustumCulled = false; g.add(x); };
    add(wood, T.mat(WOOD, { uW: { value: pic(env.renderer, "khcheb") }, uWn: { value: pic(env.renderer, "khcheb-n") }, uSeed: { value: seed }, uL, uDim })); add(clay, T.mat(CLAY, { uInk, uS: { value: pic(env.renderer, "selsal") }, uL, uDim })); add(brass, metal); scene.add(g); return { g, uInk, uDim };
  };
  const set3 = [board(0.13), board(0.52), board(0.81)], shade = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(SHADOW_FRAG, { uDark: { value: 0.8 } }, T.soft)); shade.rotation.x = -Math.PI / 2; shade.renderOrder = -4; scene.add(shade);
  const open: Spring = { x: -0.6, v: 0 };
  const write = async () => {
    const k = data.surahs.join(); if (k === key && inks.length) return; key = k; const my = ++job, list = [data.surahs[0], data.surahs[1], data.surahs[2]];
    const [texts] = await Promise.all([Promise.all(list.map((s) => (s ? fetchChapter(s, "ar").then((c) => c.verses.slice(0, 12).map((v) => openTanwin(v.text)), () => []) : []))), fontsReady([[`20px ${family}`, "بسم"]])]);
    if (gone || my !== job) return;
    inks.forEach((t) => t.dispose()); inks = list.map((s, i) => ink(s, texts[i])); set3.forEach((b, i) => { b.uInk.value = inks[i]; b.g.visible = true; }); env.wake(1.5);
  };
  set3.forEach((b) => { b.g.visible = false; });
  return {
    scene, cam, still: true,
    frame: (dt, t, hand: Hand) => {
      T.time.value = t; const live = spring(open, env.reduced ? 0 : hand.on, 70, 12, dt), k = open.x, cx = (data.at - 0.5) * w, y = -h / 2 + 10 + S * 0.81 * 0.97, D = room.u.uDeep.value; cam.eye(cx * 0.4 + hand.on * clamp(hand.x, -w / 2, w / 2) * 0.35, h * 0.04 + hand.on * clamp(hand.y, -h / 2, h / 2) * 0.2);
      // L-weseteniya 9eddam, j-jouj l-khrin m-tekkyin 3la l-7it
      ([[0, 0.10, -D * 0.30, 0.02, 0, 1], [-1, 0.34, -D * 0.66, 0.13, 0.30, 0.62], [1, -0.34, -D * 0.66, -0.13, 0.30, 0.62]] as const).forEach(([s, ry, z, rz, up, dim], i) => { const b = set3[i]; b.g.scale.setScalar(S * (i ? 0.93 : 1)); b.g.position.set(cx + s * S * (0.60 + 0.13 * k), y + (i ? up * S * 0.12 : 0) + (i ? 0 : k * 5), z + (i ? 0 : k * 16)); b.g.rotation.set(-0.13 + (i ? 0 : 0.10 * k), ry * (1 - 0.25 * k), rz * (1 + 0.45 * k), "YXZ"); b.uDim.value = dim + (i ? 0.16 * k : 0); });
      shade.position.set(cx, -h / 2 + 2, -D * 0.40); shade.scale.set(S * 2.9, D * 0.95, 1); return live;
    },
    set: (d) => { data = d; void write(); },
    size: (a, b) => { w = a; h = b; S = Math.min((h - (data.at === 0.5 ? 92 : 24)) / 1.66, w * (data.at === 0.5 ? 0.38 : 0.235)); cam.size(w, h, Math.max(560, w * 1.2)); room.size(w, h); room.u.uDeep.value = clamp(h * 0.42, 80, 150); room.u.uTile.value = 40; room.u.uE.value = 1.15; const cx = (data.at - 0.5) * w; room.u.uL.value.set(cx, h * 0.32, 40); uL.value.set(cx - w * 0.25, h * 0.7, 300); },
    dispose: () => { gone = true; inks.forEach((t) => t.dispose()); T.empty(); },
  };
};
export const loadBoards = () => Promise.all([yawmGlb(), ready("khcheb", "khcheb-n", "selsal")]).then(([glb]) => boardsOf(glb));
