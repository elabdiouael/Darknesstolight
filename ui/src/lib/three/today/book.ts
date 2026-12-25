// L-mushaf m-7loul 3la "rehal" (7ammala d l-khcheb): sfa7i m-9ewssin, tekhanet-hom = ch7al 9riti w ch7al b9a, n-nass l-7a9i9i d la page
// li wsselti liha, w l-wer9a kat-dour 7a9i9i (kat-t-lwa, w l-wejhin fihom n-nass). Kay-9erreb lik mli t-dir l-yed fo9o.
// Sakna: 0 frame (kat-t-rsem ghir mli chi 7aja t-t7errek).
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, DoubleSide, Group, Mesh, Scene, Texture, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Env, Hand, Make, Piece } from "../atelier";
import { GOLD, Spring, WindowCamera, clamp, damp, ease, fontsReady, paint, roundRect, spring, sweep } from "../kit";
import { inkPage, pageText, spreadOf } from "./pageInk";
import { BRASS_FRAG, SHADOW_FRAG, niche, toolbox } from "./studio";
import { PlaneGeometry } from "three";

export interface BookData { /** page li kat-ban */ page: number; /** aya (index global) li wsselti liha */ mark: number; /** 0..1 */ read: number; /** blasst l-kteb f l-canvas: 0 = iser, 1 = imin */ at: number; /** phone: l-kteb kay-3emmer l-3ard */ fill: boolean }

const SEG = 30, V = 0.2; // V = mayl d kol nos (rehal)
const PAGE_V = /* glsl */ `
attribute float aL; varying vec3 vP, vN; varying vec2 vUv; varying float vL;
void main() { vUv = uv; vL = aL; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
const PAGE_F = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; varying float vL; uniform sampler2D uR, uLeft; uniform vec3 uL, uHand; uniform float uOn, uLift, uDim;
void main() {
  // Imin: s = b3d 3la l-ka3b. L-wejh li l-fo9 f l-imin = page l-imin, w f l-iser = page l-iser
  bool r = gl_FrontFacing; vec3 N = normalize(vN); if (!r) N = -N;
  vec3 tx = r ? texture2D(uR, vUv).rgb : texture2D(uLeft, vec2(1.0 - vUv.x, vUv.y)).rgb;
  vec3 Ld = uL - vP; float d = length(Ld); Ld /= d; float lam = max(dot(N, Ld), 0.0);
  vec3 V = normalize(cameraPosition - vP), Hh = normalize(V + Ld);
  float gutter = 1.0 - 0.62 * exp(-vL * 0.055) - 0.10 * exp(-vL * 0.016);
  vec3 hd = uHand - vP; float hl = uOn * exp(-dot(hd.xy, hd.xy) / 16000.0);
  vec3 col = tx * tx * (vec3(0.30, 0.30, 0.25) + vec3(1.04, 0.92, 0.72) * lam * 0.80 + vec3(1.0, 0.80, 0.46) * hl * 0.34) * gutter * uDim;
  // L-7ber d dhab kay-lme3 (lon: asfer m-chebbe3)
  float gilt = smoothstep(0.10, 0.34, tx.r - tx.b) * smoothstep(0.95, 0.72, tx.r); col += ${GOLD} * gilt * (pow(max(dot(N, Hh), 0.0), 18.0) * 0.8 + hl * 0.8) * gutter;
  // Wer9a wa9fa: d-dow kay-douz mnha
  col += vec3(1.0, 0.80, 0.48) * uLift * (0.10 + 0.30 * pow(max(dot(-N, Ld), 0.0), 1.5)) * tx;
  gl_FragColor = vec4(1.0 - exp(-col * 1.62), 1.0);
}`;
const EDGE_F = /* glsl */ `
varying vec3 vP, vN; varying vec2 vUv; uniform vec3 uL; uniform float uN;
void main() {
  vec3 N = normalize(vN), Ld = normalize(uL - vP); float y = vUv.y * uN, aa = fwidth(y), l = smoothstep(0.5 - aa, 0.5 + aa, abs(fract(y + 0.18 * sin(vUv.x * 0.05)) - 0.5) * 1.6 + 0.12), mixl = clamp(1.6 - aa * 1.2, 0.0, 1.0);
  vec3 c = mix(vec3(0.70, 0.57, 0.34), vec3(0.96, 0.87, 0.66), mix(0.62, l, mixl)); c *= 0.24 + 0.80 * abs(dot(N, Ld)); c *= 0.55 + 0.45 * smoothstep(0.0, 0.25, vUv.y);
  gl_FragColor = vec4(1.0 - exp(-c * 1.4), 1.0);
}`;
const COVER_F = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform vec3 uL; uniform vec2 uHalf;
void main() {
  vec3 N = normalize(vN), Ld = normalize(uL - vP), V = normalize(cameraPosition - vP); vec2 e = uHalf - abs(vO.xy); float d = min(e.x, e.y);
  float g = smoothstep(1.4, 0.4, abs(d - 4.0)) + smoothstep(0.9, 0.2, abs(d - 6.6)) * 0.7;
  vec3 c = mix(vec3(0.016, 0.135, 0.092) * (0.85 + 0.3 * vnoise(vO.xy * 0.7)), vec3(0.75, 0.50, 0.19), clamp(g, 0.0, 1.0));
  vec3 lit = c * (0.35 + 1.25 * max(dot(N, Ld), 0.0)) + mix(vec3(0.06, 0.11, 0.08), ${GOLD}, clamp(g, 0.0, 1.0)) * pow(max(dot(N, normalize(V + Ld)), 0.0), 30.0) * 0.8;
  gl_FragColor = vec4(ton(lit), 1.0);
}`;
/** Khcheb d l-3er3ar m-n9ouch: njoum + khtout d dhab m-nezzlin */
const WOOD_F = /* glsl */ `
varying vec3 vP, vN, vO; varying vec2 vUv; uniform vec3 uL; uniform float uTile;
void main() {
  vec3 N = normalize(vN), Ld = uL - vP, V = normalize(cameraPosition - vP); float r = length(Ld); Ld /= r;
  vec3 a = abs(normalize(vN)); vec2 q = vUv * vec2(1.0); float grain = vnoise(vec2(vO.y * 0.045 + vO.x * 0.01, (vO.x + vO.z) * 0.55)) * 0.6 + vnoise(vec2(vO.y * 0.2, (vO.x + vO.z) * 1.7)) * 0.4;
  vec3 wood = mix(vec3(0.115, 0.046, 0.016), vec3(0.34, 0.165, 0.062), grain);
  vec4 z = zellige((vO.xy + vec2(0.0, vO.z)) / uTile); float aa = (fwidth(vO.x) + fwidth(vO.y) + fwidth(vO.z)) / uTile, inlay = 1.0 - smoothstep(0.03, 0.03 + aa * 1.4, z.x);
  vec3 c = mix(wood, vec3(0.78, 0.54, 0.22), inlay * 0.85); c = mix(c, c * 0.62, z.y * (1.0 - inlay) * 0.5);
  float lam = max(dot(N, Ld), 0.0); vec3 lit = c * (0.36 + 1.5 * lam) + ${GOLD} * pow(max(dot(N, normalize(V + Ld)), 0.0), 34.0) * (0.10 + 0.7 * inlay);
  gl_FragColor = vec4(ton(lit), 1.0);
}`;

export const makeBook: Make<BookData> = (env: Env): Piece<BookData> => {
  const T = toolbox(env), scene = new Scene(), cam = new WindowCamera(), uL = { value: new Vector3(0, 300, 420) }, uHand = { value: new Vector3() }, uOn = { value: 0 };
  const room = niche(T); scene.add(room.mesh); room.u.uTile.value = 54; room.u.uDado.value = 0;
  const all = new Group(), book = new Group(), stand = new Group(); all.add(stand, book); scene.add(all);

  /* ---- Textures: sfa7i m-rsoumin merra wa7da, kat-t-khebba ---- */
  const TW = env.lite ? 600 : env.coarse ? 720 : 880, TH = Math.round(TW * 1.42), probe = document.createElement("span"); probe.className = "quran-text"; probe.style.display = "none"; document.body.append(probe);
  const family = getComputedStyle(probe).fontFamily; probe.remove();
  const cache = new Map<string, CanvasTexture>(), aniso = Math.min(8, env.renderer.capabilities.getMaxAnisotropy());
  const blank = T.keep(new DataTexture(new Uint8Array([250, 243, 224, 255]), 1, 1)); blank.needsUpdate = true;
  let gone = false;
  const font = fontsReady([[`20px ${family}`, "بسم ۝"]]);
  const texOf = async (page: number, mark: number) => {
    const key = `${page}:${mark}`, hit = cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
    const [text] = await Promise.all([pageText(page).catch(() => null), font]);
    if (gone) return blank;
    const tex = paint(TW, TH, (c) => inkPage(c, TW, TH, page, text, family, mark), aniso);
    if (text) cache.set(key, tex); else T.keep(tex);
    env.renderer.initTexture(tex);
    return tex;
  };
  const trim = (inUse: Set<Texture>) => { for (const [k, t] of cache) { if (cache.size <= 8) break; if (!inUse.has(t)) { t.dispose(); cache.delete(k); } } };

  /* ---- Wer9a: 1 x SEG, m-7souba 3la CPU ghir mli kat-t7errek ---- */
  const newSheet = () => {
    const g = T.keep(new BufferGeometry()), n = (SEG + 1) * 2, idx: number[] = [], uv = new Float32Array(n * 2);
    for (let i = 0; i <= SEG; i++) { uv.set([i / SEG, 0, i / SEG, 1], i * 4); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("uv", new BufferAttribute(uv, 2)); g.setAttribute("aL", new BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx);
    return g;
  };
  let W = 260, H = 370, thickR = 12, thickL = 16;
  const angle = (s: number, thick: number) => V + (thick / (W * 0.085)) * Math.exp(-s / (W * 0.085)) - 0.10 * ease((s / W - 0.55) / 0.45);
  /** t: 0 = na3sa f l-iser, 1 = na3sa f l-imin */
  const bend = (g: BufferGeometry, t: number) => {
    const p = g.attributes.position as BufferAttribute, nr = g.attributes.normal as BufferAttribute, l = g.attributes.aL as BufferAttribute; let x = 0, z = 0; const ds = W / SEG;
    for (let i = 0; i <= SEG; i++) {
      const s = i * ds, R = angle(s, thickR), Lf = Math.PI - angle(s, thickL), k = t <= 0 ? 0 : t >= 1 ? 1 : ease(clamp(t * 1.5 - 0.5 * (s / W) * (1 - 0.35 * t))), phi = Lf + (R - Lf) * k, c = Math.cos(phi), sn = Math.sin(phi);
      if (i) { x += c * ds; z += sn * ds; }
      for (let j = 0; j < 2; j++) { p.setXYZ(i * 2 + j, x, (j - 0.5) * H, z); nr.setXYZ(i * 2 + j, -sn, 0, c); l.setX(i * 2 + j, s); }
    }
    p.needsUpdate = nr.needsUpdate = l.needsUpdate = true;
  };
  const pageMat = (lift: number) => T.mat(PAGE_F, { uL, uHand, uOn, uR: { value: blank }, uLeft: { value: blank }, uLift: { value: lift }, uDim: { value: 1 } }, { vert: PAGE_V, side: DoubleSide });
  const matR = pageMat(0), matL = pageMat(0), matT = pageMat(0), gR = newSheet(), gL = newSheet(), gT = newSheet();
  const leaf = new Mesh(gT, matT), pages = [new Mesh(gR, matR), new Mesh(gL, matL), leaf]; pages.forEach((m) => { m.frustumCulled = false; book.add(m); }); leaf.visible = false;

  /* ---- 7afat s-sfa7i + ghlaf + rehal (kay-t-3awdo ghir mli l-9ias kay-tbeddel) ---- */
  const edgeMat = T.mat(EDGE_F, { uL, uN: { value: 7 } }, T.two), coverMat = T.mat(COVER_F, { uL, uHalf: { value: new Vector2() } }), woodMat = T.mat(WOOD_F, { uL, uTile: { value: 26 } }), brass = T.mat(BRASS_FRAG, { uL, uE: { value: 0.9 }, uHot: { value: 0 } });
  let built: BufferGeometry[] = [], parts: Mesh[] = [];
  const put = (g: BufferGeometry, m: ConstructorParameters<typeof Mesh>[1], to: Group) => { const x = new Mesh(g, m as never); x.frustumCulled = false; to.add(x); built.push(g); parts.push(x); return x; };
  const edges = (side: 1 | -1, thick: number) => {
    // 7chiya l-t7taniya (9eddamek) + l-berraniya: mn l-page l-fo9aniya l l-ghlaf
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let x = 0, z = 0; const ds = W / SEG;
    const quad = (a: number[], b: number[], n: number[], u0: number, u1: number) => { const k = pos.length / 3; pos.push(...a, ...b); nor.push(...n, ...n); uv.push(u0, 0, u1, 1); return k; };
    for (let i = 0; i <= SEG; i++) {
      const s = i * ds, a = angle(s, thick); if (i) { x += Math.cos(a) * ds; z += Math.sin(a) * ds; }
      const bx = s * Math.cos(V) * 0.985, bz = s * Math.sin(V); const k = quad([side * bx, -H / 2, bz], [side * x, -H / 2, z], [0, -1, 0], s, s); if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
    const bx = side * W * Math.cos(V) * 0.985, bz = W * Math.sin(V), n = [side * Math.cos(V), 0, Math.sin(V)], k = quad([bx, -H / 2, bz], [side * x, -H / 2, z], n, 0, 0); quad([bx, H / 2, bz], [side * x, H / 2, z], n, H, H); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
    return g;
  };
  const build = () => {
    parts.forEach((p) => p.removeFromParent()); built.forEach((g) => g.dispose()); built = []; parts = [];
    bend(gR, 1); bend(gL, 0);
    put(edges(1, thickR), edgeMat, book); put(edges(-1, thickL), edgeMat, book);
    const cw = W + 11, ch = H + 20; coverMat.uniforms.uHalf.value.set(cw / 2, ch / 2);
    for (const s of [1, -1]) { const c = put(new BoxGeometry(cw, ch, 5), coverMat, book); c.rotation.y = -s * V; c.position.set(s * (cw / 2) * Math.cos(V), 0, (cw / 2) * Math.sin(V) - 3.4); }
    // Rehal: 2 dfouf m-t9at3in 3la l-ka3b; r-rejlin nazlin l l-ard
    const D = H * 0.74, arm = W * 0.8, leg = W * 0.6, th = 13, bar: BufferGeometry[] = [];
    for (const s of [1, -1]) {
      const up = put(new BoxGeometry(arm, D, th, 1, 1, 1), woodMat, stand); up.rotation.y = -s * V; up.position.set(s * (arm / 2) * Math.cos(V), 0, (arm / 2) * Math.sin(V) - 13);
      const a = 0.86, dn = put(new BoxGeometry(leg, D, th, 1, 1, 1), woodMat, stand); dn.rotation.y = s * a; dn.position.set(s * (leg / 2) * Math.cos(a), 0, -(leg / 2) * Math.sin(a) - 13);
      for (const e of [-1, 1]) { const g = sweep(roundRect(0, 0, 16, 16, 7.9, 5), [[0, -2], [1.5, 0], [0, 2]], true); g.rotateY(Math.PI / 2); g.translate(s * leg * Math.cos(a), e * (D / 2 - 14), -leg * Math.sin(a) - 13); bar.push(g); }
    }
    const pin = new BoxGeometry(9, D + 10, 9); pin.rotateY(Math.PI / 4); pin.translate(0, 0, -15); pin.deleteAttribute("uv"); bar.forEach((g) => { g.deleteAttribute("uv"); g.deleteAttribute("aS"); });
    put(mergeGeometries([pin.toNonIndexed(), ...bar.map((g) => g.toNonIndexed())])!, brass, stand);
    built.push(pin, ...bar);
    // Chrit (ruban) khder
    const rib = new PlaneGeometry(11, H * 0.24, 1, 8), rp = rib.attributes.position as BufferAttribute;
    for (let i = 0; i < rp.count; i++) { const y = rp.getY(i) / (H * 0.24) + 0.5; rp.setZ(i, 10 - (1 - y) * (1 - y) * 46 + Math.sin(y * 5) * 2); rp.setX(i, rp.getX(i) + Math.sin(y * 3.4) * 5 - 18); }
    rib.translate(0, -H / 2 - H * 0.09, 0); rib.computeVertexNormals();
    put(rib, ribbon, book);
  };
  const ribbon = T.mat(`varying vec3 vP, vN; varying vec2 vUv; uniform vec3 uL; void main() { vec3 N = normalize(vN); float e = smoothstep(0.42, 0.36, abs(vUv.x - 0.5)); vec3 c = mix(vec3(0.72, 0.5, 0.2), vec3(0.03, 0.27, 0.18), e) * (0.4 + 0.9 * abs(dot(N, normalize(uL - vP)))); if (vUv.y < 0.05 + 0.10 * (1.0 - abs(vUv.x - 0.5) * 2.0) * 1.0 - 0.02) discard; gl_FragColor = vec4(ton(c), 1.0); }`, { uL }, T.two);
  const shade = new Mesh(T.keep(new PlaneGeometry(1, 1)), T.mat(SHADOW_FRAG, { uDark: { value: 0.85 } }, T.soft)); shade.rotation.x = -Math.PI / 2; scene.add(shade); shade.renderOrder = -5;

  /* ---- 7ala ---- */
  let data: BookData = { page: 1, mark: 0, read: 0, at: 0.5, fill: false }, shown = -1, mark = -1, w = 1, h = 1, turning: { t: number; dir: 1 | -1; tr: Texture; tl: Texture } | null = null, job = 0, first = true;
  const near: Spring = { x: 0, v: 0 }; let ex = 0, ey = 0, hx = 0, hy = 0;
  const place = () => {
    if (w < 2) return;
    // W mn l-3ard / t-toul li m-wejdin
    const box = data.fill ? w : Math.min(w * 0.62, 760); W = Math.min(box * (data.fill ? 0.435 : 0.44), h * (data.fill ? 0.62 : 0.52), 330); H = W * 1.40;
    const total = Math.min(30, W * 0.105); thickR = 3 + total * data.read; thickL = 3 + total * (1 - data.read);
    build();
  };
  const swap = async () => {
    const { page, mark: mk } = data, my = ++job, { right, left } = spreadOf(page);
    const [tr, tl] = await Promise.all([texOf(right, mk), texOf(left, mk)]);
    if (gone || my !== job) return;
    const old = { r: matR.uniforms.uR.value as Texture, l: matL.uniforms.uLeft.value as Texture }, from = shown; shown = right;
    if (from < 0 || from === right || env.reduced) { matR.uniforms.uR.value = tr; matL.uniforms.uLeft.value = tl; turning = null; leaf.visible = false; env.wake(0.3); }
    else if (right > from) { // l-page jaya: wer9a mn l-iser l l-imin (b7al l-mushaf)
      matT.uniforms.uLeft.value = old.l; matT.uniforms.uR.value = tr; matL.uniforms.uLeft.value = tl; matR.uniforms.uR.value = old.r; turning = { t: 0, dir: 1, tr, tl };
    } else { matT.uniforms.uR.value = old.r; matT.uniforms.uLeft.value = tl; matR.uniforms.uR.value = tr; matL.uniforms.uLeft.value = old.l; turning = { t: 1, dir: -1, tr, tl }; }
    env.wake(1.6); mark = mk;
    trim(new Set([tr, tl, old.r, old.l]));
    // S-sfa7i jayin wajdin 9bel ma t-9elleb
    const idle = (window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 700))) as (f: () => void) => number;
    idle(() => { if (gone || my !== job) return; const n = spreadOf(right + 2); if (right + 2 <= 603) void texOf(n.right, mk).then(() => { if (!gone && my === job) idle(() => { if (!gone && my === job) void texOf(n.left, mk); }); }); });
  };

  const frame = (dt: number, _t: number, hand: Hand) => {
    let live = false;
    if (first) { first = false; near.x = env.reduced ? 0 : -0.9; }
    live = spring(near, hand.on * (env.coarse ? 0 : 1), 60, 13, dt) || live;
    hx = damp(hx, hand.over ? hand.x : 0, 6, dt); hy = damp(hy, hand.over ? hand.y : 0, 6, dt);
    const px = ex, py = ey; ex = damp(ex, (data.at - 0.5) * w * 0.55 + clamp(hx, -w / 2, w / 2) * 0.22, 5, dt); ey = damp(ey, h * 0.10 + clamp(hy, -h / 2, h / 2) * 0.16, 5, dt);
    live = live || Math.abs(px - ex) + Math.abs(py - ey) > 0.03;
    cam.eye(ex, ey);
    const cx = (data.at - 0.5) * w, k = near.x, tilt = 0.80 - 0.30 * Math.max(0, k) - 0.16 * Math.min(0, k), lift = Math.max(0, k);
    const deep = room.u.uDeep.value, base = -h / 2 + h * (data.fill ? 0.19 : 0.17), zc = -deep * 0.32;
    stand.position.set(cx, base + (W * 0.6 * Math.sin(0.86) + 13) * Math.sin(0.80) * 0.62 + H * 0.37 * Math.cos(0.80) * 0.58, zc); stand.rotation.x = -0.80;
    book.position.copy(stand.position); book.position.y += 6 + lift * h * 0.045; book.position.z += lift * W * 0.18; book.rotation.x = -tilt; book.rotation.y = clamp((hx - cx) / w, -0.5, 0.5) * 0.16 * lift;
    shade.position.set(cx, -h / 2 + 2, zc - 4); shade.scale.set(W * 2.5, W * 1.25, 1);
    uL.value.set(cx - w * 0.10, h * 0.62, 260); room.u.uL.value.set(cx, h * 0.34, 30); room.u.uShade.value.set(cx, zc, W * 0.95, W * 0.5);
    uHand.value.set(hx, hy, 60); uOn.value = hand.on;
    if (turning) {
      live = true; turning.t = clamp(turning.t + (turning.dir * dt) / 1.05); bend(gT, turning.t); leaf.visible = true; matT.uniforms.uLift.value = Math.sin(turning.t * Math.PI);
      const done = turning.dir > 0 ? turning.t >= 1 : turning.t <= 0;
      matR.uniforms.uDim.value = 1 - 0.30 * Math.sin(Math.min(1, turning.t) * Math.PI) * (turning.dir > 0 ? 1 : 0.6); matL.uniforms.uDim.value = 1 - 0.30 * Math.sin(Math.min(1, turning.t) * Math.PI);
      if (done) { matR.uniforms.uR.value = turning.tr; matL.uniforms.uLeft.value = turning.tl; matR.uniforms.uDim.value = matL.uniforms.uDim.value = 1; leaf.visible = false; turning = null; }
    }
    return live;
  };
  return {
    scene, cam, still: true, frame,
    set: (d) => { const p = data; data = d; if (p.read !== d.read || p.at !== d.at || p.fill !== d.fill) place(); if (d.page !== p.page || d.mark !== mark || shown < 0) void swap(); },
    size: (a, b) => { w = a; h = b; cam.size(w, h, Math.max(900, w * 0.95)); room.u.uDeep.value = clamp(h * 0.62, 150, 340); room.size(w, h); room.u.uE.value = 1.15; place(); },
    dispose: () => { gone = true; built.forEach((g) => g.dispose()); cache.forEach((t) => t.dispose()); T.empty(); },
  };
};
