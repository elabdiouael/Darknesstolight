// "7erf l-mushaf" (reader): l-wra9 d l-mushaf mchouf mn l-7afa d dheb. Jerr b sba3: l-wra9 kay-t-9elleb t7t yeddek w l-ktab kay-t-7el f s-sef7a li wselti liha.
//  - Kol wer9a = instance; l-7enya f l-vertex shader (0 khdma d l-CPU). 30 lsan d l-ajza2, w chrit dheb f l-3lama dyalek.
//  - S-sef7a 1 3la l-imin (b7al l-mushaf).
import { BoxGeometry, DoubleSide, Group, HemisphereLight, DirectionalLight, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Plane, Raycaster, Scene, ShaderMaterial, Vector2, Vector3 } from "three";
import { applyStudioEnvironment } from "./nour3d";
import { sheet } from "./khcheb";
import { Spring, clamp, damp, fontsReady, spring } from "./kit";
import type { TableHand, TableMake, TablePiece } from "./tawla";

export interface HarfData { page: number; /** sef7at l-3lama (0 = walo) */ mark: number; juz: number; /** awel sef7a d kol joz2 */ starts: number[] }
const LAST = 604, H = 1, D = 0.62, MAX = 302;
/** 7enya: l-wra9 9dam l-blassa l-me7loula kay-mil l barra, w kay-n9es m3a l-bo3d (w >= H * open -> l-wra9 3emmro ma kay-t9ate3) */
const BEND = /* glsl */ `uniform float uL, uFocus, uOpen, uFlut, uT; const float WID = 0.98;
float lean(float x) { float s = x - uFocus, e = exp(-abs(s) / WID); return sign(s) * uOpen * e * clamp((uL * 0.5 - uFocus * sign(s)) / 1.5, 0.0, 1.0) + uFlut * e * sin(s * 9.0 - uT * 16.0) * 0.12; }
vec3 bend(vec3 p, float x) { float a = lean(x) * (0.35 + 0.65 * p.y); return vec3(x + p.x * cos(a) + sin(a) * p.y, cos(a) * p.y - p.x * sin(a), p.z); }`;

export const makeHarf: TableMake<HarfData> = async ({ renderer, wake, emit }) => {
  await fontsReady([['700 40px "Amiri"', "٠١٢٣٤٥٦٧٨٩"]]);
  const scene = new Scene(), env = applyStudioEnvironment(renderer, scene), cam = new PerspectiveCamera(13, 1, 1, 60), bin: { dispose: () => void }[] = [], keep = <T extends { dispose: () => void }>(x: T) => { bin.push(x); return x; }; scene.environmentIntensity = 0.5;
  const sun = new DirectionalLight(0xffe2b0, 2.4); sun.position.set(-3, 5, 6); scene.add(sun, new HemisphereLight(0xfff0d0, 0x0a2a1e, 0.8)); const root = new Group(); scene.add(root);
  const u = { uL: { value: 8 }, uFocus: { value: 0 }, uOpen: { value: 0 }, uFlut: { value: 0 }, uT: { value: 0 }, uN: { value: MAX }, uThin: { value: 0.02 }, uCur: { value: 0 } }, eye = new Matrix4();
  // Wejh d wer9a: itar khder w stour (khtout, machi 7rof)
  const page = keep(sheet(256, 256, (c) => { c.fillStyle = "#f6ecd0"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#1c6b4c"; c.lineWidth = 7; c.strokeRect(17, 17, 222, 222); c.strokeStyle = "#c99a38"; c.lineWidth = 3; c.strokeRect(27, 27, 202, 202); c.fillStyle = "rgba(48, 32, 12, 0.62)"; for (let i = 0; i < 9; i++) c.fillRect(40, 46 + i * 20, 176, 6); }, { aniso: 8 }));
  const leaves = new InstancedMesh(keep(new BoxGeometry(1, H, D, 1, 10, 1).translate(0, H / 2, 0)), keep(new ShaderMaterial({
    uniforms: { ...u, uPage: { value: page } }, vertexShader: `${BEND} uniform float uN, uThin; varying vec3 vN; varying vec2 vUv; varying float vX, vY;
void main() { float q = (float(gl_InstanceID) + 0.5) / uN, x = uL * (0.5 - q); vX = x; vY = position.y; vUv = uv; vN = normal; vec3 p = bend(vec3(position.x * uThin, position.y, position.z), x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uPage; uniform float uFocus, uOpen, uCur, uN; varying vec3 vN; varying vec2 vUv; varying float vX, vY; float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }
void main() { float s = vX - uFocus, near = exp(-abs(s) * 5.0), read_ = step(uCur - 0.0001, vX); vec3 c; vec3 gold = mix(vec3(0.62, 0.36, 0.07), vec3(0.98, 0.72, 0.26), 0.35 + 0.65 * h1(floor(vX * 70.0)));
  if (abs(vN.x) > 0.5) { c = texture2D(uPage, vUv).rgb * (0.42 + 0.80 * smoothstep(0.0, 0.9, vY) * smoothstep(0.0, 0.5, uOpen)); }
  else if (vN.y > 0.5) { c = mix(gold * 0.62, gold * 1.15, read_) * (0.5 + 0.5 * smoothstep(0.0, 0.3, 0.5 - abs(vUv.x - 0.5))) + vec3(1.0, 0.74, 0.32) * near * 0.35; }
  else { float gap = smoothstep(0.0, 0.30, 0.5 - abs(vUv.x - 0.5)), edge = (0.34 + 0.66 * gap) * smoothstep(0.0, 0.10, vY) * (1.0 - 0.5 * smoothstep(0.93, 1.0, vY)); vec3 cream = mix(vec3(0.62, 0.50, 0.32), vec3(0.90, 0.80, 0.58), h1(floor(vX * 140.0))); c = mix(cream, gold, 0.30 + 0.42 * read_) * (0.35 + 0.60 * edge); c += vec3(0.9, 0.62, 0.22) * near * 0.22 * vY; }
  gl_FragColor = vec4(abs(vN.x) > 0.5 ? c : pow(max(c, 0.0), vec3(2.0)) * 1.25, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })), MAX); leaves.frustumCulled = false; for (let i = 0; i < MAX; i++) leaves.setMatrixAt(i, eye); root.add(leaves);

  // L-ajza2: lsan b ra9m
  const CELL = 96, nums = keep(sheet(CELL * 6, CELL * 5, (c) => { c.clearRect(0, 0, CELL * 6, CELL * 5); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '700 62px "Amiri", serif'; for (let i = 0; i < 30; i++) c.fillText(String(i + 1).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]), (i % 6) * CELL + CELL / 2, Math.floor(i / 6) * CELL + CELL * 0.54); }, { srgb: false, aniso: 8 }));
  const tabG = keep(new PlaneGeometry(1, 1).translate(0, 0.5, 0)), at = new InstancedBufferAttribute(new Float32Array(30 * 3), 3), tabs = new InstancedMesh(tabG, keep(new ShaderMaterial({ side: DoubleSide, transparent: true, uniforms: { ...u, uNums: { value: nums } },
    vertexShader: `${BEND} attribute vec3 aTab; varying vec2 vUv, vCell; varying float vOn, vNum;
void main() { float x = aTab.x, i = float(gl_InstanceID), w = aTab.y; vOn = floor(aTab.z); vNum = fract(aTab.z) * 2.0; vUv = uv; vCell = vec2(mod(i, 6.0), 4.0 - floor(i / 6.0)); vec3 b = bend(vec3(0.0, ${H.toFixed(1)}, 0.0), x); float a = lean(x); vec3 p = b + vec3(position.x * w + sin(a) * position.y * 0.22, position.y * 0.22 * cos(a) - 0.01, ${(D / 2 - 0.04).toFixed(3)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D uNums; varying vec2 vUv, vCell; varying float vOn, vNum;
void main() { vec2 q = vUv - 0.5; float r = length(max(abs(vec2(q.x, max(q.y, 0.0))) - vec2(0.24, 0.20), 0.0)); if (r > 0.27) discard; vec3 c = vOn > 1.5 ? vec3(0.98, 0.72, 0.24) : vOn > 0.5 ? vec3(0.05, 0.30, 0.19) : vec3(0.17, 0.23, 0.19); c = mix(c, vec3(0.80, 0.56, 0.18), smoothstep(0.20, 0.235, r));
  float n = vNum * texture2D(uNums, (vCell + vec2(vUv.x, clamp(vUv.y * 0.92 + 0.02, 0.0, 1.0))) / vec2(6.0, 5.0)).a; c = mix(c, vOn > 1.5 ? vec3(0.10, 0.05, 0.01) : vec3(1.0, 0.90, 0.66), n); gl_FragColor = vec4(pow(c * (0.80 + 0.30 * vUv.y), vec3(2.1)) * 1.2, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })), 30); tabG.setAttribute("aTab", at); tabs.frustumCulled = false; for (let i = 0; i < 30; i++) tabs.setMatrixAt(i, eye); root.add(tabs);

  // Chrit l-3lama: 7rir dheb li nazel mn bin l-wra9
  const silk = keep(new ShaderMaterial({ side: DoubleSide, uniforms: { ...u, uX: { value: 0 } }, vertexShader: `${BEND} uniform float uX; varying vec2 vUv; void main() { vUv = uv; vec3 b = bend(vec3(0.0, 1.0, 0.0), uX); float k = 1.0 - uv.y; vec3 p = k < 0.28 ? vec3(b.x, b.y + 0.012, mix(-0.10, ${(D / 2 + 0.02).toFixed(3)}, k / 0.28)) : vec3(mix(b.x, uX, (k - 0.28) * 1.1), b.y - (k - 0.28) * 1.02, ${(D / 2 + 0.02).toFixed(3)} + 0.02 * (1.0 + sin(k * 9.0))); p.x += position.x * 0.10; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; void main() { if (vUv.y < 0.07 * (1.0 - abs(vUv.x - 0.5) * 2.0)) discard; vec3 c = mix(vec3(0.05, 0.42, 0.27), vec3(0.16, 0.72, 0.48), 0.5 + 0.5 * sin(vUv.y * 9.0 + 1.0)); c = mix(c, vec3(1.0, 0.78, 0.32), step(0.40, abs(vUv.x - 0.5))); gl_FragColor = vec4(pow(c, vec3(2.0)), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })), ribbon = new Mesh(keep(new PlaneGeometry(1, 1, 1, 22)), silk); ribbon.frustumCulled = false; root.add(ribbon);

  // L-ghlaf: jouj dfef w l-9a3
  const leather = keep(new MeshStandardMaterial({ color: 0x0a3d2a, roughness: 0.42, metalness: 0.15 })), brass = keep(new MeshStandardMaterial({ color: 0xd9a848, metalness: 1, roughness: 0.28 })), box = keep(new BoxGeometry(1, 1, 1)), put = (m: MeshStandardMaterial) => { const o = new Mesh(box, m); root.add(o); return o; };
  const base = put(leather), lip = put(brass), ends = [-1, 1].map((s) => ({ s, a: put(leather), b: put(brass) }));

  let data: HarfData | null = null, w = 1, L = 8, seen = 0, live = 0, follow = false, was = "", num5 = false; const f: Spring = { x: 0, v: 0 }, ray = new Raycaster(), V2 = new Vector2(), P = new Vector3(), front = new Plane(new Vector3(0, 0, 1), -D / 2);
  const xOf = (p: number) => L * (0.5 - (p - 1) / (LAST - 1)), pageAt = (x: number, y: number) => { ray.setFromCamera(V2.set(x, y), cam); return ray.ray.intersectPlane(front, P) ? clamp(Math.round(1 + (0.5 - P.x / L) * (LAST - 1)), 1, LAST) : 0; };
  const label = () => { if (!data) return; const step = L / 30; num5 = step * w < 17; data.starts.forEach((p, i) => { const big = !num5 || (i + 1) % 5 === 0 || i === 0, on = i + 1 === data!.juz ? 2 : i + 1 < data!.juz ? 1 : 0; const tw = num5 ? (big ? step * 1.7 : step * 0.62) : Math.min(0.27, step * 0.86); at.setXYZ(i, clamp(xOf(p), (tw - L) / 2, (L - tw) / 2), tw, on + (big ? 0.5 : 0)); }); at.needsUpdate = true; ribbon.visible = data.mark > 0; silk.uniforms.uX.value = xOf(data.mark || 1); u.uCur.value = xOf(data.page); };
  const frame = (dt: number, t: number, hand: TableHand): boolean => {
    seen += dt; const mouse = hand.at && !hand.down, on = !!hand.at && (mouse || follow || Math.abs(hand.pull) > 4); if (hand.down && Math.abs(hand.pull) > 4) follow = true; if (!hand.down) follow = false;
    if (on && hand.at) { const p = pageAt(...hand.at); if (p && p !== live) { live = p; emit("page", p); } } else if (live) { live = 0; emit("page", 0); }
    const goal = xOf(live || data?.page || 1); let busy = spring(f, goal, live ? 240 : 70, live ? 27 : 14, dt);
    u.uFocus.value = f.x; const open = seen < 0.25 ? 0 : live ? 0.86 : 0.46, o = damp(u.uOpen.value, open, 6, dt); u.uOpen.value = o; const fl = damp(u.uFlut.value, Math.min(1, Math.abs(f.v) * 0.32), 9, dt); u.uFlut.value = fl < 0.004 ? 0 : fl; u.uT.value = t; if (Math.abs(o - open) > 0.003 || u.uFlut.value > 0) busy = true;
    root.rotation.y = hand.lookX * 0.018; root.rotation.x = -hand.lookY * 0.03; return busy;
  };
  const piece: TablePiece<HarfData> = {
    scene, cam, frame, pick: (x, y) => { const p = pageAt(x, y); return p ? ["page", p] : null; },
    set: (d) => { const first = !data; data = d; label(); const k = `${d.page}`; if (first) { f.x = xOf(d.page); } if (k !== was) { was = k; wake(0.3); } },
    size: (pw, ph) => {
      const VH = 1.86, dist = VH / 2 / Math.tan((cam.fov * Math.PI) / 360), el = 0.44; cam.aspect = pw / ph; w = ph / VH; L = Math.max(2, VH * cam.aspect - 0.42); u.uL.value = L; const n = Math.round(clamp(L / 0.034, 90, MAX)); u.uN.value = n; leaves.count = n; u.uThin.value = (L / n) * 1.04;
      const my = 0.60; cam.position.set(0, my + Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, my, 0); cam.updateProjectionMatrix();
      base.scale.set(L + 0.20, 0.07, D + 0.10); base.position.y = -0.04; lip.scale.set(L + 0.22, 0.016, D + 0.12); lip.position.y = -0.076; for (const { s, a, b } of ends) { a.scale.set(0.075, H + 0.07, D + 0.10); a.position.set(s * (L / 2 + 0.055), H / 2 + 0.01, 0); b.scale.set(0.083, 0.02, D + 0.11); b.position.set(s * (L / 2 + 0.055), H + 0.05, 0); }
      if (data) { label(); f.x = xOf(data.page); f.v = 0; }
    },
    dispose: () => { leaves.dispose(); tabs.dispose(); bin.forEach((x) => x.dispose()); env.dispose(); },
  };
  return piece;
};
