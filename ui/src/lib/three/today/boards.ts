// Lwa7 l-msid: 3 lou7at d l-khcheb (b7al li kan-7efdo fihom), m-ktoubin b s-smegh: awwel l-ayat dyal kol soura li khass-ha mouraja3a.
import { BufferGeometry, CanvasTexture, Group, Mesh, PlaneGeometry, Scene, Vector3 } from "three";
import { getSurah } from "@/lib/quran";
import { openTanwin } from "@/lib/tanwin";
import { fetchChapter } from "@/services/quran/quranText";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, P2, Spring, WindowCamera, clamp, fontsReady, paint, plate, spring, sweep } from "../kit";
import { SHADOW_FRAG, niche, toolbox } from "./studio";

export interface BoardsData { surahs: number[]; /** 0..1: blasst l-lwa7 f l-3ard */ at: number }
const FACE = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform sampler2D uInk; uniform vec3 uL; uniform float uDim;
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Ld = normalize(uL - vP); vec2 q = vO.xy; float g = vnoise(vec2(q.x * 26.0 + 2.5 * vnoise(q * 3.0), q.y * 1.6)) * 0.6 + vnoise(vec2(q.x * 80.0, q.y * 4.0)) * 0.4;
  // S-salsal (tin bied) li kay-dahnou bih l-lou7a, w l-khcheb 3la l-7afa
  vec3 wood = mix(vec3(0.20, 0.092, 0.034), vec3(0.45, 0.245, 0.10), g), clay = mix(vec3(0.70, 0.56, 0.36), vec3(0.88, 0.76, 0.54), g); vec4 k = texture2D(uInk, vUv); vec3 c = mix(wood, clay, k.r); c = mix(c, vec3(0.085, 0.040, 0.014), k.g * 0.93); c = mix(c, vec3(0.70, 0.47, 0.17), k.b);
  float lam = max(dot(N, Ld), 0.0); vec3 lit = c * (0.30 + 1.0 * lam) + ${GOLD} * k.b * pow(max(dot(N, normalize(Ld + V)), 0.0), 20.0) * 0.6;
  gl_FragColor = vec4(1.0 - exp(-lit * uDim * 1.55), 1.0);
}`;
const EDGE = `varying vec3 vP, vN, vO; uniform vec3 uL; uniform float uDim; void main() { vec3 N = normalize(vN), Ld = normalize(uL - vP), V = normalize(cameraPosition - vP); float g = vnoise(vO.xy * vec2(30.0, 4.0)); vec3 c = mix(vec3(0.17, 0.075, 0.026), vec3(0.42, 0.22, 0.085), g) * (0.32 + 1.1 * max(dot(N, Ld), 0.0)) + vec3(0.9, 0.6, 0.3) * pow(max(dot(N, normalize(Ld + V)), 0.0), 24.0) * 0.25; gl_FragColor = vec4(ton(c * uDim), 1.0); }`;
// Chkel l-lou7a (3ard 1, toul 1.62): wedda l-fo9 b tou9ba
const HW = 0.5, HB = -0.81, HT = 0.52;
const outline = (): P2[] => { const half: P2[] = [[HW - 0.05, HB], [HW, HB + 0.05], [HW, HT - 0.10], [HW - 0.012, HT - 0.05], [HW - 0.05, HT - 0.012]]; for (let i = 1; i <= 12; i++) { const t = i / 12, a = t * Math.PI * 0.5; half.push([0.45 - 0.27 * Math.sin(a), HT + 0.12 * (1 - Math.cos(a))]); } half.push([0.165, 0.70], [0.15, 0.75], [0.10, 0.795], [0.04, 0.81]); return [...half, ...half.slice().reverse().map(([x, y]) => [-x, y] as P2)]; };
const hole = (): P2[] => Array.from({ length: 22 }, (_, i) => { const a = (-i / 22) * Math.PI * 2; return [Math.cos(a) * 0.045, 0.705 + Math.sin(a) * 0.045] as P2; });

export const makeBoards: Make<BoardsData> = (env: Env): Piece<BoardsData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uL = { value: new Vector3() }, room = niche(T); scene.add(room.mesh);
  const probe = document.createElement("span"); probe.className = "quran-text"; probe.style.display = "none"; document.body.append(probe); const family = getComputedStyle(probe).fontFamily; probe.remove();
  const out = outline(), TK = 0.055, faceG = T.keep(plate(out, [hole()], TK / 2)) as BufferGeometry, uv = faceG.attributes.uv, p = faceG.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, (p.getY(i) + 0.81) / 1.62);
  const sideG = T.keep(sweep(out, [[-0.012, TK / 2], [0, TK / 2 - 0.012], [0, -TK / 2]].reverse() as unknown as P2[], true)), backG = T.keep(plate(out, [hole()], -TK / 2));
  let data: BoardsData = { surahs: [], at: 0.3 }, w = 1, h = 1, S = 100, gone = false, key = "", job = 0; let inks: CanvasTexture[] = [];
  const TW = env.lite ? 300 : 440, TH = Math.round(TW * 1.62);
  // R = salsal, G = smegh, B = dhab
  const ink = (surah: number | undefined, verses: string[]) => paint(TW, TH, (c) => {
    const u = TW / 100, y = (v: number) => (1 - (v + 0.81) / 1.62) * TH, L = 7 * u, R = TW - 7 * u, top = y(HT - 0.06), bot = y(HB + 0.07); c.fillStyle = "#000"; c.fillRect(0, 0, TW, TH); c.globalCompositeOperation = "lighter";
    c.fillStyle = "#f00"; c.fillRect(L, top, R - L, bot - top); c.strokeStyle = "#00f"; c.lineWidth = 0.7 * u; c.strokeRect(L + 2 * u, top + 2 * u, R - L - 4 * u, bot - top - 4 * u); c.direction = "rtl"; c.textBaseline = "alphabetic"; c.strokeStyle = "#0f0";
    const lh = 13 * u; let ty = top + 16 * u; const rule = (yy: number) => { c.globalAlpha = 0.22; c.lineWidth = 0.25 * u; c.beginPath(); c.moveTo(L + 6 * u, yy); c.lineTo(R - 6 * u, yy); c.stroke(); c.globalAlpha = 1; };
    if (!surah) { for (; ty < bot - 6 * u; ty += lh) rule(ty); return; }
    c.fillStyle = "#0f0"; c.textAlign = "center"; c.font = `${10.5 * u}px ${family}`; c.fillText(getSurah(surah).ar, TW / 2, ty); c.fillStyle = "#00f"; c.fillRect(L + 22 * u, ty + 5.5 * u, R - L - 44 * u, 0.6 * u); ty += lh * 1.35;
    // Ayat KAMLIN bark: li ma kat-dkhol-ch kamla ma kat-t-ktebch
    let fs = 7.8 * u; const width = R - L - 13 * u, wrap = (t: string) => { c.font = `${fs}px ${family}`; const lines: string[] = []; let line = ""; for (const wd of t.split(" ")) { const n = line ? `${line} ${wd}` : wd; if (line && c.measureText(n).width > width) { lines.push(line); line = wd; } else line = n; } lines.push(line); return lines; };
    const room_ = () => Math.floor((bot - 7 * u - ty) / (fs * 1.75)) + 1; let text = ""; for (const v of verses) { const n = text ? `${text} ۝ ${v}` : v; if (wrap(n).length > room_()) break; text = n; }
    if (!text && verses[0]) for (fs = 6.8 * u; fs > 3.6 * u; fs -= 0.5 * u) if (wrap(verses[0]).length <= room_()) { text = verses[0]; break; }
    c.fillStyle = "#0f0"; if (text) wrap(text).forEach((l) => { c.fillText(l, TW / 2, ty); ty += fs * 1.75; }); else for (; ty < bot - 6 * u; ty += lh) rule(ty);
  }, 4);
  const board = (z: number) => { const g = new Group(), uInk = { value: null as CanvasTexture | null }, uDim = { value: 1 }, edge = T.mat(EDGE, { uL, uDim }, T.two); g.add(new Mesh(faceG, T.mat(FACE, { uInk, uL, uDim })), new Mesh(sideG, edge), new Mesh(backG, edge)); g.children.forEach((m) => { m.frustumCulled = false; }); g.position.z = z; scene.add(g); return { g, uInk, uDim }; };
  const set3 = [board(0), board(0), board(0)], shade = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(SHADOW_FRAG, { uDark: { value: 0.8 } }, T.soft)); shade.rotation.x = -Math.PI / 2; shade.renderOrder = -4; scene.add(shade);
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
