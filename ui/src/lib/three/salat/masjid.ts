// Masjid sghir 3la 9orss d zellige (rayon = 1): sala b 5 9was (= 5 salawat), sahn b khessa, riwaq mn kol jiha, som3a mghribiya b sebka, 9ermoud khder.
// Kolchi geometrie wa7da (lib/three/mason.ts).
import { Mason, MAT } from "../mason";
import type { P2 } from "../kit";

const { plaster, tile, zellige, brass, glow, wood, water, leaf, stone, sebka } = MAT;
/** Blassat l-9nadel (f l-maquette) */
export const LAMPS: readonly (readonly [number, number, number])[] = [[-0.23, 0.13, 0.56], [0.23, 0.13, 0.56], [0, 0.20, -0.10], [0, 0.10, 0.17]];
/** Ras s-som3a */
export const TOP = 1.2;

const jamur = (m: Mason, y: number, k: number) => { m.use(brass); m.lathe([[0.006 * k, y], [0.006 * k, y + 0.19 * k]], 6); [[0.030, 0.012], [0.022, 0.070], [0.014, 0.112]].forEach(([r, h]) => m.in(0, y + h * k, 0, 0, () => m.ball(r * k, 10))); };

export const minaret = (m: Mason) => {
  const w = 0.215, H = 0.80;
  m.use(plaster, 0.5).box(w * 1.12, 0.06, w * 1.12);
  m.use(plaster, 0.35).box(w, H, w, { top: false, ao: 0.7 });
  for (let i = 0; i < 4; i++) m.in(0, 0, 0, (i * Math.PI) / 2, () => {
    const z = w / 2;
    // Sebka f itar, chrit zellige l-fo9, w cherjem b 9ews
    m.use(sebka, 17).quad([-w * 0.36, 0.40, z + 0.004], [w * 0.36, 0.40, z + 0.004], [w * 0.36, 0.67, z + 0.004], [-w * 0.36, 0.67, z + 0.004], [[-w * 0.36, 0], [w * 0.36, 0], [w * 0.36, 0.27], [-w * 0.36, 0.27]]);
    m.use(zellige, 22).quad([-w / 2, 0.71, z + 0.005], [w / 2, 0.71, z + 0.005], [w / 2, 0.775, z + 0.005], [-w / 2, 0.775, z + 0.005]);
    m.use(brass); [0.70, 0.775].forEach((y) => m.quad([-w / 2, y, z + 0.007], [w / 2, y, z + 0.007], [w / 2, y + 0.008, z + 0.007], [-w / 2, y + 0.008, z + 0.007]));
    m.in(0, 0, z + 0.0115, 0, () => m.arcade(w * 0.5, 0.17, [{ x: 0, w: 0.062, h: 0.12, y: 0.02, lit: 6 }], { deep: 0.010, every: 6, wall: [plaster, 0.1] }));
    m.in(0, 0.18, z + 0.0115, 0, () => m.arcade(w * 0.5, 0.15, [{ x: 0, w: 0.052, h: 0.105, y: 0.02, lit: 6 }], { deep: 0.010, every: 6, wall: [plaster, 0.1] }));
    m.in(0, H, z - 0.012, 0, () => { m.use(plaster, 0.1); m.merlons(w, 0.036, 4); });
  });
  m.use(stone).quad([-w / 2, H, w / 2], [w / 2, H, w / 2], [w / 2, H, -w / 2], [-w / 2, H, -w / 2]);
  // L-3zri (l-borj sghir) + 9obba m-dell3a + jamour
  m.in(0, H, 0, 0, () => {
    const s = 0.108; m.use(plaster, 0.2).box(s, 0.165, s, { ao: 0.8 });
    for (let i = 0; i < 4; i++) m.in(0, 0, 0, (i * Math.PI) / 2, () => { m.in(0, 0.03, s / 2 + 0.0115, 0, () => m.arcade(s * 0.8, 0.10, [{ x: 0, w: 0.045, h: 0.082, lit: 6 }], { deep: 0.010, every: 8 })); m.use(zellige, 26).quad([-s / 2, 0.138, s / 2 + 0.003], [s / 2, 0.138, s / 2 + 0.003], [s / 2, 0.162, s / 2 + 0.003], [-s / 2, 0.162, s / 2 + 0.003]); });
    m.in(0, 0.165, 0, 0, () => { m.use(tile); m.dome(0.056, 0.078, 16, 6, 0.6); });
    jamur(m, 0.243, 0.9);
  });
};

const cypress = (m: Mason, h: number) => { m.use(wood).box(0.012, 0.04, 0.012, { top: false }); m.in(0, 0.03, 0, 0, () => { m.use(leaf, 0.2); m.lathe([[0.001, 0], [0.030, h * 0.16], [0.034, h * 0.36], [0.022, h * 0.72], [0.001, h]], 9, { ao: 0.8 }); }); };
const orange = (m: Mason, r: number) => {
  m.use(wood).box(0.014, 0.07, 0.014, { top: false }); m.use(leaf, 0.7); m.in(0, 0.055, 0, 0, () => m.ball(r, 9));
  m.use(brass); [[0.8, 0.5, 0.5], [2.6, 0.9, 0.6], [4.4, 0.6, 0.2], [5.5, 1.2, 0.8]].forEach(([t, y]) => m.in(Math.sin(t) * r * 0.86, 0.055 + r * y, Math.cos(t) * r * 0.86, 0, () => m.ball(0.0085, 5)));
};
const lantern = (m: Mason, x: number, z: number) => m.in(x, 0, z, 0, () => { m.use(stone).box(0.05, 0.085, 0.05); m.in(0, 0.085, 0, 0, () => { m.use(glow, 8).box(0.026, 0.036, 0.026, { ao: 1 }); m.use(brass).in(0, 0.036, 0, 0, () => m.hip(0.040, 0.040, 0.026)); }); });

export const masjidGeometry = (lite: boolean) => {
  const m = new Mason(), seg = lite ? 48 : 72;
  // ---- L-9orss: zellige, 7afa d n-n7as, jarda dayra, sahn
  m.use(zellige, 8).disc(0.985, 0, seg);
  m.use(leaf, 0.35).lathe([[0.965, 0.010], [0.80, 0.014]], seg); m.use(stone).lathe([[0.80, 0.014], [0.80, 0.026], [0.775, 0.026]], seg);
  m.use(brass).lathe([[1.0, -0.055], [1.030, -0.045], [1.036, -0.018], [1.022, 0.004], [0.985, 0.012], [0.965, 0.006]], seg);
  m.use(zellige, 13).lathe([[0.965, -0.140], [1.0, -0.055]], seg);
  // L-9a3 (m-dell3, b7al 9obba m-9louba) + 7ebba d n-n7as
  m.use(brass).lathe([[0.93, -0.165], [0.965, -0.140]], seg); m.use(tile).lathe([[0.02, -0.40], [0.16, -0.375], [0.42, -0.305], [0.70, -0.235], [0.93, -0.165]], seg, { flute: 0.35 });
  m.use(brass); m.in(0, -0.47, 0, 0, () => m.ball(0.036, 12)); m.lathe([[0.05, -0.395], [0.02, -0.41], [0.012, -0.44]], 10);
  // Sahn mrebbe3 b derjat
  m.in(0, 0, 0.06, 0, () => { m.use(stone).box(1.26, 0.022, 1.16); });
  m.use(zellige, 9, 1).quad([-0.60, 0.0235, 0.60], [0.60, 0.0235, 0.60], [0.60, 0.0235, -0.50], [-0.60, 0.0235, -0.50], [[-0.60, -0.60], [0.60, -0.60], [0.60, 0.50], [-0.60, 0.50]]);
  [0, 1, 2].forEach((i) => m.in(0, 0, 0.66 + i * 0.035, 0, () => { m.use(stone, 0.5).box(0.44 - i * 0.03, 0.019 - i * 0.006, 0.05); }));

  m.down(0, 0.022, 0);
  // ---- S-sala: 5 9was f l-wejh
  const HW = 1.24, HZ = -0.24, HH = 0.285;
  m.in(0, 0, HZ, 0, () => {
    m.arcade(HW, HH, [-2, -1, 0, 1, 2].map((i) => ({ x: i * 0.225, w: i ? 0.150 : 0.172, h: i ? 0.205 : 0.232, lit: i + 2 })), { deep: 0.075, every: lite ? 4 : 2, wall: [plaster] });
    m.use(zellige, 24); [-1.5, -0.5, 0.5, 1.5].forEach((i) => m.quad([i * 0.225 - 0.030, 0, 0.004], [i * 0.225 + 0.030, 0, 0.004], [i * 0.225 + 0.030, 0.10, 0.004], [i * 0.225 - 0.030, 0.10, 0.004]));
    m.use(sebka, 15).quad([-HW / 2, 0.240, 0.003], [-0.10, 0.240, 0.003], [-0.10, 0.272, 0.003], [-HW / 2, 0.272, 0.003]).quad([0.10, 0.240, 0.003], [HW / 2, 0.240, 0.003], [HW / 2, 0.272, 0.003], [0.10, 0.272, 0.003]);
  });
  m.in(0, 0, HZ - 0.22, 0, () => { m.use(plaster, 0.25).box(HW, HH, 0.44, { faces: "blr", top: false }); });
  m.in(0, HH, HZ - 0.205, 0, () => { m.use(wood).box(HW + 0.05, 0.014, 0.50); m.in(0, 0.014, 0, 0, () => { m.use(tile).hip(HW + 0.075, 0.53, 0.135, HW - 0.42); m.use(brass).in(0, 0.133, 0, 0, () => m.box(HW - 0.42, 0.010, 0.012)); }); });
  // 9obba f l-west (fo9 l-mi7rab): mrebb3a + 9ermoud + jamour
  m.in(0, HH + 0.02, HZ - 0.13, 0, () => { m.use(plaster, 0.1).box(0.284, 0.175, 0.284, { top: false }); [0, 1, 2, 3].forEach((i) => m.in(0, 0, 0, (i * Math.PI) / 2, () => { m.use(plaster, 0.1).quad([-0.155, 0, 0.155], [0.155, 0, 0.155], [0.155, 0.075, 0.155], [-0.155, 0.075, 0.155]); m.in(0, 0.075, 0.155, 0, () => m.arcade(0.31, 0.10, [-1, 0, 1].map((k) => ({ x: k * 0.075, w: 0.040, h: 0.062, lit: 7 })), { deep: 0.012, every: 8, wall: [plaster, 0.1] })); m.use(zellige, 24).quad([-0.155, 0.152, 0.158], [0.155, 0.152, 0.158], [0.155, 0.173, 0.158], [-0.155, 0.173, 0.158]); })); m.in(0, 0.175, 0, 0, () => { m.use(wood).box(0.35, 0.010, 0.35); m.use(tile).in(0, 0.010, 0, 0, () => m.hip(0.37, 0.37, 0.165)); jamur(m, 0.165, 0.8); }); });
  // ---- Riwaq mn l-jnab
  [-1, 1].forEach((s) => m.in(s * 0.555, 0, 0.14, -s * (Math.PI / 2), () => {
    m.arcade(0.74, 0.175, [-1.5, -0.5, 0.5, 1.5].map((i) => ({ x: i * 0.175, w: 0.125, h: 0.145, lit: 7 })), { deep: 0.05, every: lite ? 6 : 3 });
    m.in(0, 0, -0.065, 0, () => m.use(plaster, 0.3).box(0.74, 0.175, 0.13, { faces: "blr", top: false }));
    m.in(0, 0.175, -0.06, 0, () => { m.use(wood).box(0.76, 0.009, 0.165); m.in(0, 0.009, 0, 0, () => m.use(tile).hip(0.785, 0.185, 0.058, 0.60)); });
  }));
  // ---- Som3a, sour l-9eddam, 9nadel
  m.in(-0.46, 0, -0.60, 0, () => minaret(m));
  [-1, 1].forEach((s) => m.in(s * 0.435, 0, 0.60, 0, () => { m.use(plaster, 0.15).box(0.37, 0.060, 0.035); m.in(0, 0.060, 0, 0, () => { m.use(plaster, 0.05); m.merlons(0.37, 0.030, 7); }); }));
  lantern(m, -0.23, 0.60); lantern(m, 0.23, 0.60);
  // ---- Khessa: najma + tasa d n-n7as + ma
  m.in(0, 0, 0.17, 0, () => {
    m.use(stone).star(0.150, 0.030); m.use(zellige, 30).star(0.135, 0.0315); m.in(0, 0.032, 0, 0, () => m.use(water).star(0.118, 0.001));
    m.use(stone).lathe([[0.030, 0.03], [0.014, 0.045], [0.014, 0.078]], 12); m.lathe([[0.014, 0.078], [0.052, 0.094], [0.056, 0.100], [0.048, 0.099]], 18); m.use(water).lathe([[0.050, 0.098], [0.0, 0.0985]], 18);
  });
  m.use(water); m.quad([-0.012, 0.0030, 0.02], [0.012, 0.0030, 0.02], [0.012, 0.0030, -0.22], [-0.012, 0.0030, -0.22]).quad([-0.45, 0.0030, 0.182], [-0.15, 0.0030, 0.182], [-0.15, 0.0030, 0.158], [-0.45, 0.0030, 0.158]).quad([0.15, 0.0030, 0.182], [0.45, 0.0030, 0.182], [0.45, 0.0030, 0.158], [0.15, 0.0030, 0.158]);
  ([[-0.30, 0.40], [0.30, 0.40], [-0.30, -0.04], [0.30, -0.04]] as P2[]).forEach(([x, z]) => m.in(x, 0, z, x * 7 + z, () => { m.use(stone).star(0.060, 0.012); orange(m, 0.052); }));
  m.up();
  // ---- Jarda dayra
  const ring: [number, number][] = [[0.62, 0.30], [0.98, 0.24], [1.34, 0.20], [1.75, 0.26], [2.15, 0.31], [2.6, 0.24], [3.5, 0.27], [3.95, 0.33], [4.4, 0.25], [4.72, 0.21], [5.1, 0.28], [5.5, 0.24]];
  ring.forEach(([t, h], i) => m.in(Math.sin(t) * 0.885, 0.012, Math.cos(t) * 0.885, i, () => cypress(m, h)));
  [0.40, 5.88, 0.80, 5.46, 1.16, 5.28, 2.36, 3.72].forEach((t, i) => m.in(Math.sin(t) * 0.89, 0.010, Math.cos(t) * 0.89, i, () => { m.use(leaf, 0.9); m.dome(0.040 + 0.012 * (i % 3), 0.045, 8, 4); }));
  return m.build();
};
