"use client";

// Thème "Riya7" dyal l-mushaf: jouj chbabik (grilles) dyal 7rir m-tarrzin b najmat, f fada2 3D, kay-t7errkou bo7dhom b7al ila darebhom ri7.
//  - L-7araka kamla f l-vertex shader (3 mawjat + hebba "gust" li kat-douz 3la l-chebka) -> 0 khdma l l-JS, 4 draw calls.
//  - Teqlab dyal la page = hebba dyal ri7 f nefs l-jiha.
//  - Canvas wa7ed ta7t l-mushaf (l-background 3D dyal l-app wa9ef f had l-page). Léger / bla WebGL: chebka tabta b CSS.
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { isStill } from "@/lib/motionPref";
import { createFrameGovernor, fullDpr } from "@/lib/three/frameGovernor";
import { reportSlowFrames, usePerf } from "@/lib/perf";
import type { MotionLevel } from "@/lib/readerPrefs";
import styles from "./WindLattice.module.css";

const WIND = /* glsl */ `
  uniform float uT, uAmp, uFront, uGust, uDir, uSeed;
  // 3elw dyal t-toub f no9ta p: hebbat kbar (g) kat-douz, w ta7t menhom tayat sghar
  float wind(vec2 p) {
    float w = p.x + p.y * 0.35 + uSeed;
    float g = 0.34 + 0.66 * smoothstep(-0.35, 1.0, sin(w * 0.21 - uT * 0.5 + 1.3 * sin(p.y * 0.23 + uT * 0.17)));
    float h = 0.66 * sin(w * 0.62 - uT * 1.3 + 1.0 * sin(p.y * 0.34 + uT * 0.3))
            + 0.27 * sin(p.y * 0.95 + w * 0.42 - uT * 1.1)
            + 0.13 * sin(w * 1.9 - uT * 2.7 + p.y * 0.8);
    float f = (p.x * uDir - uFront) * 0.34;
    return (h * g + uGust * 1.7 * exp(-f * f)) * uAmp;
  }`;

const clothMaterial = (seed: number, cells: number, amp: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: {
    uT: { value: 0 }, uAmp: { value: amp }, uFront: { value: -99 }, uGust: { value: 0 }, uDir: { value: 1 }, uSeed: { value: seed },
    uCells: { value: cells }, uLine: { value: new THREE.Color() }, uStar: { value: new THREE.Color(0xf0cf86) }, uFill: { value: new THREE.Color(0x1d7f8e) }, uAlpha: { value: 1 },
  },
  vertexShader: /* glsl */ `
    ${WIND}
    varying vec2 vP, vUv2; varying vec3 vN, vV; varying float vH;
    void main() {
      vec2 p = position.xy; vUv2 = uv; vP = p;
      float e = 0.22, h = wind(p), hx = wind(p + vec2(e, 0.0)), hy = wind(p + vec2(0.0, e));
      vec2 d = vec2(hx - h, hy - h) / e;
      vH = h;
      // T-toub kay-tjebbed f sath dyalo (machi ghir l-9eddam): l-khotot kay-t3ewjo b s-sa7
      vec3 q = vec3(p - d * 0.42 * uAmp, h);
      vN = normalMatrix * normalize(vec3(-d, 1.0));
      vec4 mv = modelViewMatrix * vec4(q, 1.0);
      vV = -mv.xyz; gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uCells, uAlpha; uniform vec3 uLine, uStar, uFill;
    varying vec2 vP, vUv2; varying vec3 vN, vV; varying float vH;
    float ink(float d, float w, float aa) { return 1.0 - smoothstep(w - aa, w + aa, abs(d)); }
    void main() {
      vec2 c = vP * uCells, a = abs(fract(c) - 0.5);          // 0.5 = 3la l-khit
      float aa = max(fwidth(c.x), fwidth(c.y)) * 0.9, far = clamp(1.0 - aa * 2.6, 0.0, 1.0);
      vec2 n = 0.5 - a;                                       // masafa l l-3o9da (najma)
      float bx = max(n.x, n.y), by = (n.x + n.y) * 0.7071;
      float star = min(bx, by) - 0.17;                        // khatam: morabba3 + morabba3 mdewwer
      float grid = ink(min(n.x, n.y), 0.016, aa) * step(0.0, star);
      float inner = ink(min(max(a.x, a.y), (a.x + a.y) * 0.7071) - 0.12, 0.007, aa);
      float st = ink(star, 0.014, aa), core = 1.0 - smoothstep(0.035 - aa, 0.035 + aa, length(n));
      vec3 N = normalize(vN), V = normalize(vV); if (dot(N, V) < 0.0) N = -N;
      vec3 L = normalize(vec3(-0.45, 0.75, 0.55));
      float dif = clamp(dot(N, L), 0.0, 1.0), rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
      float sp = pow(clamp(dot(N, normalize(L + V)), 0.0, 1.0), 26.0);
      float crest = smoothstep(0.1, 1.3, vH);
      float fold = dif * dif;
      vec3 col = uFill * (0.17 + 1.25 * fold + 0.55 * rim) + uLine * sp * 0.5;
      float al = 0.3 + 0.5 * fold + 0.3 * sp;
      float lit = 0.46 + 0.95 * fold + 1.1 * sp + 0.3 * crest;
      vec3 thread = uLine * (grid * 0.8 + inner * 0.4) + uStar * (st + core * 1.2);
      float ta = clamp(grid * 0.7 + inner * 0.35 + st + core, 0.0, 1.0) * mix(0.35, 1.0, far);
      col = mix(col, thread * lit, ta * 0.86); al = mix(al, min(1.0, 0.3 + lit * 0.7), ta);
      vec2 b = smoothstep(vec2(0.0), vec2(0.2), vUv2) * smoothstep(vec2(0.0), vec2(0.2), 1.0 - vUv2);
      gl_FragColor = vec4(col, al * b.x * b.y * uAlpha);
    }`,
});

const skyMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { uLine: { value: new THREE.Color() } },
  vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }",
  fragmentShader: /* glsl */ `
    varying vec2 vU; uniform vec3 uLine;
    void main() {
      vec3 c = mix(vec3(0.004, 0.016, 0.026), vec3(0.012, 0.05, 0.07), smoothstep(0.0, 1.0, vU.y));
      c += uLine * 0.07 * exp(-6.0 * length((vU - vec2(0.24, 0.92)) * vec2(1.0, 0.8)));
      c += vec3(0.05, 0.03, 0.005) * exp(-7.0 * length(vU - vec2(0.9, 0.12)));
      // Dither khfif: bla "banding" f OLED
      c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
});

/** Ghobra li dayha r-ri7 */
const dust = (n: number) => {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i * 3] = Math.random() * 24 - 12; a[i * 3 + 1] = Math.random() * 20 - 10; a[i * 3 + 2] = -3 - Math.random() * 9; s[i] = Math.random(); }
  g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("aS", new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uX: { value: 0 }, uT: { value: 0 }, uPx: { value: 1 }, uLine: { value: new THREE.Color() } },
    vertexShader: `attribute float aS; uniform float uX, uT, uPx; varying float vA;
      void main(){ vec3 p = position; p.x = mod(p.x + 12.0 + uX * (0.6 + aS), 24.0) - 12.0; p.y += sin(uT * (0.5 + aS) + aS * 40.0) * 0.6;
        vA = (0.25 + 0.75 * aS) * smoothstep(12.0, 9.0, abs(p.x)); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uPx * (10.0 + 16.0 * aS) / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: "uniform vec3 uLine; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(uLine, vec3(1.0, 0.9, 0.7), 0.5), vA * pow(max(0.0, 1.0 - d), 2.0) * 0.6); }",
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return pts;
};

export const WindLattice = ({ color, motion, page, dir }: { color: string; motion: MotionLevel; /** Clé dyal la page: tbeddlat = hebba */ page: string; dir: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { tier } = usePerf();
  const api = useRef<{ gust: (d: number) => void; tint: (c: string) => void } | null>(null);
  const colorRef = useRef(color);
  const prev = useRef(page);

  useEffect(() => { colorRef.current = color; api.current?.tint(color); }, [color]);
  useEffect(() => {
    if (prev.current === page) return;
    prev.current = page;
    api.current?.gust(dir >= 0 ? 1 : -1);
  }, [page, dir]);

  useEffect(() => {
    const mount = ref.current;
    if (!mount || tier === "low") return;
    const lite = tier === "medium", phone = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
    const frozen = motion === "off" || isStill();
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" }); } catch { return; }
    const dprMax = fullDpr(mount.clientWidth, mount.clientHeight, phone ? 3.4e6 : 4.8e6), dprMin = Math.min(dprMax, 0.75);
    renderer.setPixelRatio(dprMax);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, 0.1, 80);
    const quad = new THREE.PlaneGeometry(2, 2), skyM = skyMaterial(), sky = new THREE.Mesh(quad, skyM);
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
    const seg = lite ? 54 : 84, geo = new THREE.PlaneGeometry(26, 26, seg, seg);
    // L-lour: chebka m3ell9a mayla · l-ta7t: chebka mefroucha kat-hrob l-ofo9
    const back = new THREE.Mesh(geo, clothMaterial(0, 1.05, 1.5)), floor = new THREE.Mesh(geo, clothMaterial(7.3, 0.95, 1.2));
    back.position.set(0.8, 2.6, -11.5); back.rotation.set(-0.3, 0.42, 0.16); back.renderOrder = -3;
    floor.position.set(-0.5, -4.6, -10); floor.rotation.set(-1.22, 0.05, -0.32); floor.renderOrder = -2;
    scene.add(back, floor);
    const motes = dust(lite ? 60 : 130); motes.renderOrder = -1; scene.add(motes);
    const cloths = [back.material, floor.material];

    const tint = (c: string) => { for (const m of [...cloths, skyM, motes.material]) m.uniforms.uLine.value.set(c); };
    tint(colorRef.current);

    let gust = 0, front = 99, gdir = 1, t = 9, blow = 0, cy = 0;
    const k = motion === "soft" ? 0.45 : 1;
    const draw = (dt: number) => {
      t += dt * (motion === "soft" ? 0.6 : 1);
      if (front < 20) { front += dt * 15; gust = Math.max(0, Math.min(1, (front + 16) / 7)) * Math.max(0, 1 - (front + 4) / 22) * k; } else gust = 0;
      blow += dt * (0.5 + gust * 6) * gdir;
      for (const m of cloths) { const u = m.uniforms; u.uT.value = t; u.uFront.value = front; u.uGust.value = gust; u.uDir.value = gdir; }
      motes.material.uniforms.uT.value = t; motes.material.uniforms.uX.value = blow;
      // Parallax: l-chebka kat-tbe3 s-scroll b chwiya + nafas dyal l-camera
      const want = Math.min(1.8, window.scrollY * 0.0007);
      cy += (want - cy) * (1 - Math.exp(-5 * (dt || 1)));
      camera.position.set(Math.sin(t * 0.13) * 0.45 * k, -cy + Math.sin(t * 0.17) * 0.25 * k, 0);
      camera.rotation.set(0.02 + cy * 0.03, Math.sin(t * 0.11) * 0.03 * k, Math.sin(t * 0.09) * 0.02 * k);
      renderer.render(scene, camera);
    };
    cloths[0].uniforms.uAmp.value *= 0.55 + 0.45 * k; cloths[1].uniforms.uAmp.value *= 0.55 + 0.45 * k;

    const layout = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false); camera.aspect = w / h;
      // Portrait: chamela wsi3a chwiya bach l-chebka tban kamla
      camera.fov = w < h ? 64 : 52; camera.updateProjectionMatrix();
      if (frozen) draw(0);
    };
    const gov = createFrameGovernor({
      maxFps: motion === "soft" ? 30 : 60, dprMax, dprMin, start: phone || lite ? 1 : 1.5, memoKey: lite ? undefined : "ltd.gov.wind.v1",
      setDpr: (v) => { renderer.setPixelRatio(v); motes.material.uniforms.uPx.value = v * 6; }, onSlow: () => { reportSlowFrames(); },
    });
    motes.material.uniforms.uPx.value = dprMax * 6;
    let raf = 0;
    const tick = (now: number) => { raf = requestAnimationFrame(tick); const dt = gov.tick(now); if (dt) draw(Math.min(dt, 0.08)); };
    const run = () => { cancelAnimationFrame(raf); if (frozen || document.hidden) return; gov.reset(); raf = requestAnimationFrame(tick); };
    layout();
    const ro = new ResizeObserver(layout); ro.observe(mount);
    document.addEventListener("visibilitychange", run);
    api.current = { gust: (d) => { if (frozen) return; gdir = d; front = -16; }, tint: (c) => { tint(c); if (frozen) draw(0); } };
    draw(0); mount.dataset.on = ""; run();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", run);
      api.current = null; delete mount.dataset.on;
      geo.dispose(); quad.dispose(); skyM.dispose(); cloths.forEach((m) => m.dispose()); motes.geometry.dispose(); motes.material.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    };
  }, [tier, motion]);

  return <div className={styles.wrap} style={{ ["--wl" as string]: color }} aria-hidden><span className={styles.flat} /><div ref={ref} className={styles.canvas} /></div>;
};
