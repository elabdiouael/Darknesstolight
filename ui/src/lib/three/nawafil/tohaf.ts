// 5 "tou7af" = 5 biban d Nawafil: dar, ktab 3la rahla, hilal b fanous, sebha, najma d zellige. Nefs l-9et3a kat-ban sghira f r-reff (rff.ts) w kbira
// f ras l-page (tohfa.ts), dayra. Kol we7da dakhel kora d rayon 1.
import { Mason, MAT } from "../mason";
import { SIDE, T8, band, each, lid } from "./qaida";

export type TohfaId = "suivi" | "liste" | "siyam" | "goul" | "tests";
export const TOHAF: readonly TohfaId[] = ["suivi", "liste", "siyam", "goul", "tests"];
const { plaster, tile, zellige, brass, glow, wood, stone, sebka } = MAT;
/** 31: zmorroda (kour d s-sebha, 9elb n-najma), 32: kaghet */
export const GEM = 31, PAPER = 32;
export const TOHFA_X = /* glsl */ `
else if (id > 30.5 && id < 31.5) { float f = pow(1.0 - max(dot(N, V), 0.0), 3.0); col = mix(vec3(0.006, 0.120, 0.078), vec3(0.030, 0.360, 0.230), vM.y); spec = 1.0; e = env(reflect(-V, N), 0.9) * vec3(0.30, 0.42, 0.34) * (0.25 + 0.75 * f) + vec3(0.02, 0.20, 0.13) * pow(max(dot(-N, uSun), 0.0), 2.0) * 0.6; }
else if (id > 31.5) { float w = fwidth(p.y) + 1e-4, l = smoothstep(0.30 - w * 9.0, 0.30, abs(fract(p.y * 9.0) - 0.5)) * step(abs(p.x - 0.30), 0.19) * step(abs(p.y), 0.30); vec2 b = abs(vec2(abs(p.x - 0.30) - 0.235, abs(p.y) - 0.355)); float fr = smoothstep(0.010 + w, 0.006, max(abs(p.x - 0.30) - 0.235, abs(p.y) - 0.355)) * smoothstep(-0.010 - w, -0.006, max(abs(p.x - 0.30) - 0.235, abs(p.y) - 0.355)); col = mix(vec3(0.93, 0.87, 0.70), vec3(0.20, 0.15, 0.07), (1.0 - l) * 0.0); col = mix(col, vec3(0.78, 0.60, 0.26), fr); spec = 0.05; }`;

const dar = (m: Mason, lite: boolean) => {
  const y = -0.86; m.use(brass); m.in(0, y, 0, 0, () => m.star(0.98, 0.03)); m.use(zellige, 9); m.in(0, y + 0.03, 0, 0, () => m.star(0.94, 0.10)); m.use(brass); m.in(0, y + 0.13, 0, 0, () => m.star(0.97, 0.025)); const b = y + 0.155, A = 0.56, w = 2 * T8 * A;
  each(m, () => m.in(0, b, A, 0, () => { m.arcade(w, 0.50, [{ x: 0, w: 0.25, h: 0.36, lit: 6 }], { deep: 0.06, every: lite ? 7 : 4, wall: [plaster, 0.2] }); m.use(zellige, 18).quad([-w / 2, 0.40, 0.004], [w / 2, 0.40, 0.004], [w / 2, 0.47, 0.004], [-w / 2, 0.47, 0.004]); }));
  m.use(tile); band(m, A + 0.13, b + 0.49, 0.42, b + 0.62); m.use(brass); band(m, A + 0.135, b + 0.47, A + 0.135, b + 0.495); const c = b + 0.61, B = 0.40, v = 2 * T8 * B;
  each(m, () => m.in(0, c, B, 0, () => m.arcade(v, 0.24, [{ x: 0, w: 0.13, h: 0.18, y: 0.03, lit: 6 }], { deep: 0.03, every: lite ? 9 : 5, wall: [plaster, 0.1] }))); m.use(brass); band(m, B + 0.02, c + 0.22, B + 0.02, c + 0.26); m.use(stone); lid(m, B + 0.02, c + 0.26);
  m.in(0, c + 0.26, 0, 0, () => { m.use(tile).lathe([[0.33, 0], [0.37, 0.09], [0.36, 0.17], [0.28, 0.28], [0.16, 0.38], [0.05, 0.46], [0.004, 0.52]], lite ? 16 : 24, { flute: 0.5 }); m.use(brass).lathe([[0.012, 0.47], [0.045, 0.56], [0.012, 0.62], [0.028, 0.66], [0.002, 0.78]], 8); });
};
const ktab = (m: Mason, lite: boolean) => {
  // Rahla: jouj lwa7 m-t9at3in b 9ews
  [-1, 1].forEach((s) => { m.down(0, -0.40, 0, 0, 1, 0, s * 0.72); m.in(0, -0.46, 0, 0, () => { m.use(wood).box(0.055, 1.02, 1.05); }); m.use(brass); [-0.53, 0.53].forEach((z) => m.in(0, -0.46, z, 0, () => m.box(0.062, 1.02, 0.012))); m.up(); });
  m.use(brass).down(0, -0.40, -0.55, 0, 1, Math.PI / 2).lathe([[0.03, 0], [0.03, 1.10]], 8).up();
  // Ktab m7loul
  m.down(0, 0.10, 0, 0, 1.18); const n = lite ? 6 : 10, Y = (t: number) => 0.115 * Math.sin(Math.PI * Math.pow(t, 0.55)) + 0.30 * t;
  [-1, 1].forEach((s) => {
    const X = (t: number) => s * 0.60 * t, C = (t: number) => Y(t) - 0.03 - 0.09 * Math.sin(Math.PI * Math.pow(t, 0.55));
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n; m.use(PAPER).quad([X(a), Y(a), 0.42], [X(b), Y(b), 0.42], [X(b), Y(b), -0.42], [X(a), Y(a), -0.42], [[a * 0.6, -0.42], [b * 0.6, -0.42], [b * 0.6, 0.42], [a * 0.6, 0.42]]);
      m.use(plaster, 0.4); [0.42, -0.42].forEach((z) => m.quad([X(a), C(a), z], [X(b), C(b), z], [X(b), Y(b), z], [X(a), Y(a), z])); m.use(GEM, 0.2).quad([X(a) * 1.05, C(a) - 0.012, 0.46], [X(b) * 1.05, C(b) - 0.012, 0.46], [X(b) * 1.05, C(b) - 0.012, -0.46], [X(a) * 1.05, C(a) - 0.012, -0.46]);
      m.use(brass); [0.46, -0.46].forEach((z) => m.quad([X(a) * 1.05, C(a) - 0.026, z], [X(b) * 1.05, C(b) - 0.026, z], [X(b) * 1.05, C(b) + 0.004, z], [X(a) * 1.05, C(a) + 0.004, z]));
    }
    m.use(plaster, 0.4).quad([X(1), C(1), 0.42], [X(1), C(1), -0.42], [X(1), Y(1), -0.42], [X(1), Y(1), 0.42]); m.use(brass).quad([X(1) * 1.05, C(1) - 0.026, 0.46], [X(1) * 1.05, C(1) - 0.026, -0.46], [X(1) * 1.05, C(1) + 0.004, -0.46], [X(1) * 1.05, C(1) + 0.004, 0.46]);
  });
  // Chrit l-mousataba
  m.use(brass).quad([-0.018, 0.02, 0.43], [0.018, 0.02, 0.43], [0.030, -0.34, 0.50], [-0.030, -0.34, 0.50]); m.up();
};
const hilal = (m: Mason, lite: boolean) => {
  const n = lite ? 18 : 30, R = 0.84, open = 2.52; m.down(0, 0, 0, 0, 1, 0, -0.62);
  const at = (i: number) => { const t = (i / n) * 2 - 1, a = t * open + Math.PI, w = 0.40 * Math.pow(Math.cos((t * Math.PI) / 2), 0.80) + 0.004, c = Math.cos(a), s = Math.sin(a), r = R - w, k = R - w * 0.52, z = w * 0.42; return { o: [c * R, s * R, 0] as const, i: [c * r, s * r, 0] as const, f: [c * k, s * k, z] as const, b: [c * k, s * k, -z] as const }; };
  for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1), d = i / n; m.use(brass, d); m.quad(p.o, q.o, q.f, p.f); m.quad(p.f, q.f, q.i, p.i); m.quad(q.o, p.o, p.b, q.b); m.quad(q.b, p.b, p.i, q.i); if (i > 3 && i < n - 4) { const L = (u: readonly number[], v: readonly number[], t: number, z: number) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t + z] as const; [1, -1].forEach((s) => { const P = s > 0 ? p.f : p.b, Q = s > 0 ? q.f : q.b; m.use(GEM, 0.5).quad(L(P, p.o, 0.20, 0.008 * s), L(Q, q.o, 0.20, 0.008 * s), L(Q, q.o, 0.72, 0.008 * s), L(P, p.o, 0.72, 0.008 * s)); }); } }
  m.up();
  // Fanous m3elle9 f l-9ern
  m.in(0.20, -0.02, 0, 0.3, () => { m.use(brass).lathe([[0.008, 0.62], [0.008, 0.24]], 6); m.lathe([[0.012, 0.30], [0.05, 0.27], [0.15, 0.16], [0.17, 0.13]], 6); m.use(glow, 7).lathe([[0.125, -0.13], [0.135, 0.13]], 6); m.use(brass); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; m.in(Math.sin(a) * 0.145, -0.15, Math.cos(a) * 0.145, a, () => m.box(0.018, 0.30, 0.018, { ao: 1 })); } m.lathe([[0.17, 0.13], [0.17, 0.155]], 6).lathe([[0.17, -0.155], [0.17, -0.13]], 6).lathe([[0.02, -0.30], [0.05, -0.25], [0.17, -0.155]], 6).lathe([[0.002, -0.40], [0.022, -0.34], [0.02, -0.30]], 6); });
  [[0.66, 0.16, 0, 0.14], [0.52, -0.22, 0, 0.07]].forEach(([x, y, z, r]) => { for (let i = 0; i < 4; i++) m.down(x, y, z, 0, 1, 0, (i * Math.PI) / 4).use(brass).lathe([[0.001, -r * (i % 2 ? 0.6 : 1)], [r * 0.18, 0], [0.001, r * (i % 2 ? 0.6 : 1)]], 4).up(); });
};
const sebha = (m: Mason, lite: boolean) => {
  const n = 33, P = (t: number) => { const a = t * Math.PI * 2; return [Math.sin(a) * (0.60 - 0.10 * Math.cos(a)), 0.18 + Math.cos(a) * 0.72, 0.16 * Math.sin(a * 2 + 0.5)] as const; };
  for (let i = 1; i < n + 1; i++) { const [x, y, z] = P(0.5 + i / (n + 1)), sep = i === 12 || i === 23; m.in(x, y - 0.066, z, 0, () => m.use(sep ? brass : GEM, (i % 3) * 0.35).ball(sep ? 0.080 : 0.066, lite ? 8 : 12)); }
  for (let i = 0; i < n * 2; i++) { const p = P((i + 0.5) / (n * 2)); if (i % 2) m.use(brass).in(p[0], p[1] - 0.02, p[2], 0, () => m.ball(0.022, 6)); }
  const [x, y, z] = P(0.5); m.in(x, y, z, 0, () => { m.use(brass).lathe([[0.002, 0.08], [0.05, 0.04], [0.075, -0.06], [0.04, -0.20], [0.05, -0.24], [0.02, -0.28]], 12); m.use(GEM, 0.8).lathe([[0.02, -0.27], [0.058, -0.32], [0.062, -0.38]], 12, { flute: 1 }); m.use(GEM, 0.3).lathe([[0.060, -0.38], [0.085, -0.56], [0.10, -0.62]], 24, { flute: 1.6 }); m.use(brass).lathe([[0.064, -0.385], [0.068, -0.36], [0.064, -0.335]], 12); });
};
const najma = (m: Mason) => {
  [1, -1].forEach((s) => { m.down(0, 0, 0, 0, 1, (s * Math.PI) / 2); m.use(zellige, 7).star(0.96, 0.07); m.use(brass); m.in(0, 0.07, 0, 0, () => m.star(0.90, 0.02)); m.in(0, 0.09, 0, SIDE / 2, () => m.use(GEM, 0.4).star(0.74, 0.06)); m.in(0, 0.15, 0, SIDE / 2, () => m.use(brass).star(0.64, 0.02)); m.in(0, 0.17, 0, 0, () => m.use(sebka, 9).star(0.54, 0.05)); m.in(0, 0.22, 0, 0, () => m.use(brass).star(0.40, 0.025)); m.in(0, 0.245, 0, SIDE / 2, () => m.use(GEM, 1).star(0.30, 0.05)); m.use(glow, 7).in(0, 0.24, 0, 0, () => m.ball(0.09, 12)); m.up(); });
};
export const tohfaMason = (id: TohfaId, lite: boolean) => { const m = new Mason(); ({ suivi: dar, liste: ktab, siyam: hilal, goul: sebha, tests: najma })[id](m, lite); return m; };
export const tohfaGeometry = (id: TohfaId, lite: boolean) => tohfaMason(id, lite).build();
