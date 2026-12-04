"use client";

// Mode focus "Khalwa" (adhkar · misbaha · dou'a) — v2
//  - Misbaha 3D DAYRA: 33 7abba + 2 fwasel (ba3d 11 w 22) + chahid b sh-chrachef, kat-dour f l-west dyal l-écran.
//    Kol tasbi7a = l-misbaha kat-dour b 7abba (spring) w l-7abba kat-douz mn "l-bab" d-dow l-ta7t.
//  - L-3add kbir f qalb l-misbaha (HTML), l-ktaba f "codex" 3la jenb (PC) wla l-ta7t (tilifoun).
//  - Tasbi7: click / lamsa f l-misbaha · swipe l-ta7t · molette · Espace / Entrée / ↓
//  - Tanaffous (4s / 4s), sawt, plein écran, wake lock, taille dyal l-khatt.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import {
  ChevronLeft, ChevronRight, Infinity as InfinityIcon, Maximize2, Minimize2, Minus, Plus, RotateCcw, Volume2, VolumeX, Wind, X,
} from "lucide-react";
import {
  applyStudioEnvironment, createEnergyRing, createGirihFloor, createGlowTexture, createNourParticles,
  createRubElHizbGeometry, disposeScene, goldMaterial,
} from "@/lib/three/nour3d";
import { holdNour, triggerWarp } from "@/lib/three/nourMood";
import { usePerf } from "@/lib/perf";
import { useI18n } from "@/i18n/I18nProvider";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { buzz } from "@/lib/adhkarStore";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { createFrameGovernor } from "@/lib/three/frameGovernor";
import styles from "./FocusSanctuary3D.module.css";


const BEADS = 33;
const TARGETS = [33, 99, 100, 1000, 0];
// Slots 3la d-dayra: 33 7abba + fasil ba3d 11 + fasil ba3d 22 + chahid = 36
const SLOTS = 36;
const STEP = (Math.PI * 2) / SLOTS;
const slotOf = (j: number) => j + (j >= 11 ? 1 : 0) + (j >= 22 ? 1 : 0);
/** Phase (b slots) li khassha tkoun f l-bab l-count hada */
const phaseOf = (count: number) => Math.floor(count / BEADS) * SLOTS + slotOf(count % BEADS);
const RING_R = 3;

// ---------- Sawt: "takka" dyal 7abba + naghma khfifa ----------
const SCALE_HZ = [293.66, 329.63, 349.23, 440.0, 466.16, 587.33, 659.25, 880.0];
let sharedAudioCtx: AudioContext | null = null;
const playBead = (step: number, round: boolean) => {
  try {
    if (!sharedAudioCtx) sharedAudioCtx = new AudioContext();
    const ctx = sharedAudioCtx;
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    const click = ctx.createOscillator(), cg = ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(220, now);
    click.frequency.exponentialRampToValueAtTime(55, now + 0.045);
    cg.gain.setValueAtTime(0.22, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    click.connect(cg).connect(ctx.destination);
    click.start(now); click.stop(now + 0.06);
    const freqs = round ? [293.66, 440.0, 587.33, 880.0] : [SCALE_HZ[step % SCALE_HZ.length]];
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, now);
      const peak = round ? 0.12 : 0.06, dur = round ? 2.4 : 0.8, t0 = now + (round ? i * 0.07 : 0.01);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    });
  } catch { /* WebAudio bloqué */ }
};

export interface FocusSanctuaryProps {
  open: boolean;
  mode: "tasbih" | "dua";
  arText: string;
  trText?: string;
  source?: string;
  /** Smiya dyal l-catégorie / l-majmou3a (ikhtiyari) */
  title?: string;
  /** Blasst had d-dikr f l-liste (ikhtiyari): 3 / 12 */
  position?: { i: number; n: number };
  count: number;
  target?: number;
  rounds?: number;
  total?: number;
  phraseId?: string;
  onPhraseChange?: (id: string) => void;
  onTargetChange?: (target: number) => void;
  onTap: () => void;
  onReset?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
}

export const FocusSanctuary3D = ({
  open, mode, arText, trText, source, title, position, count, target = 33, rounds = 0, total,
  phraseId, onPhraseChange, onTargetChange, onTap, onReset, onPrev, onNext, onClose,
}: FocusSanctuaryProps) => {
  const { t, lang } = useI18n();
  const { tier } = usePerf();
  const celebrate = useCelebrate();
  const mountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const [soundOn, setSoundOn] = useState(true);
  const [breathOn, setBreathOn] = useState(false);
  const [breathIn, setBreathIn] = useState(true);
  const [fontScale, setFontScale] = useState(1);
  const [full, setFull] = useState(false);

  // Pont m3a l-boucle 3D (bla re-render)
  const live = useRef({ phase: phaseOf(count), cyc: count % BEADS, pulse: 0, round: 0, breath: false, breathT: 0 });
  useEffect(() => {
    const L = live.current;
    L.phase = phaseOf(count);
    L.cyc = count % BEADS;
  }, [count]);
  useEffect(() => { live.current.breath = breathOn; }, [breathOn]);

  // Plein écran "app": nkhbbiw l-header, bla scroll, warp, wake lock
  useEffect(() => {
    if (!open) return;
    triggerWarp(1.2);
    // L-overlay opaque kay-ghatti l-background 3D: n-wqfouh (jouj WebGL f nefs l-wa9t = fps ta7 f tilifoun)
    const releaseBg = holdNour();
    document.body.classList.add("ltd-focus");
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then((l) => { if (alive) lock = l; else void l.release(); }).catch(() => {});
    return () => {
      alive = false;
      releaseBg();
      document.body.classList.remove("ltd-focus");
      document.body.style.overflow = prev;
      void lock?.release().catch(() => {});
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [open]);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  // Tanaffous: 4s chahi9 / 4s zafir
  useEffect(() => {
    if (!open || !breathOn) return;
    const id = setInterval(() => setBreathIn((v) => !v), 4000);
    return () => clearInterval(id);
  }, [open, breathOn]);

  const step = useCallback(() => {
    const next = count + 1;
    const round = (target > 0 && next % target === 0) || (target === 0 && next % BEADS === 0);
    const L = live.current;
    L.pulse = round ? 2.2 : 1.2;
    if (round) L.round = 1;
    if (soundOn) playBead(next, round);
    if (round) {
      buzz([30, 60, 40]);
      const r = stageRef.current?.getBoundingClientRect();
      celebrate(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {});
      triggerWarp(0.6);
    } else buzz(12);
    onTap();
  }, [count, target, soundOn, celebrate, onTap]);
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; }, [step]);

  // Clavier
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") {
        if ((e.target as HTMLElement | null)?.closest?.("button") && e.key !== "ArrowDown") return;
        e.preventDefault();
        stepRef.current();
      } else if (e.key === "ArrowRight") (lang === "ar" ? onPrev : onNext)?.();
      else if (e.key === "ArrowLeft") (lang === "ar" ? onNext : onPrev)?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, onNext, onPrev, lang]);

  // Interaction f l-misbaha: lamsa = +1, swipe l-ta7t = +1, swipe ofo9i = kat-dour, molette = +1
  const drag = useRef({ rot: 0, vel: 0 });
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;
    let down = false, lx = 0, ly = 0, accY = 0, moved = 0, wheelAt = 0;
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      down = true; lx = e.clientX; ly = e.clientY; accY = 0; moved = 0;
      el.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      moved += Math.hypot(dx, dy);
      drag.current.vel = dx * 0.006;
      accY += dy;
      if (accY > 56) { accY = 0; stepRef.current(); }
      if (accY < -40) accY = -40;
      lx = e.clientX; ly = e.clientY;
    };
    const onUp = () => { if (down && moved < 10) stepRef.current(); down = false; };
    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (e.deltaY > 12 && now - wheelAt > 170) { wheelAt = now; stepRef.current(); }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [open]);

  // ==================== Scène Three.js: misbaha dayra ====================
  useEffect(() => {
    if (!open) return;
    const mount = mountRef.current, stage = stageRef.current;
    if (!mount || !stage) return;
    const low = tier === "low", lite = tier !== "high";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: "high-performance" });
    } catch { mount.parentElement?.classList.add(styles.noGl); return; }
    // Résolution adaptative (governor): kat-bda b l-a9sa w kat-hbet ghir ila l-fps ta7 (Max: ma kat-hbetch t7t 1.25x)
    const dprMax = Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75);
    const dprMin = Math.min(dprMax, lite ? 1 : 1.25);
    renderer.setPixelRatio(dprMax);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    applyStudioEnvironment(renderer, scene);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

    scene.add(new THREE.AmbientLight(0x2a5f7a, 0.7));
    const key = new THREE.PointLight(0xffe7b0, 120, 40); key.position.set(4, 5, 9); scene.add(key);
    const rim = new THREE.PointLight(0x5cc8ff, 70, 40); rim.position.set(-6, -2, 4); scene.add(rim);
    const gateLight = new THREE.PointLight(0xffd36b, 18, 6); scene.add(gateLight);
    const glowTex = createGlowTexture();

    // Ard + particules (ambiance)
    const floor = low ? null : createGirihFloor(80, 0.42);
    if (floor) { floor.mesh.position.set(0, -6.2, -8); scene.add(floor.mesh); }
    const particles = createNourParticles(lite ? 220 : 480, [24, 16, 12], 0.9, 60);
    particles.material.uniforms.uPixelRatio.value = dprMax;
    scene.add(particles.points);

    // Rig: kolchi li kay-tbe3 l-misbaha (dayra + bab + hala)
    const rig = new THREE.Group();
    scene.add(rig);
    // Najma kbira mn l-lour (kat-dour b chwiya)
    const star = new THREE.Mesh(createRubElHizbGeometry(5.2, 3.9, 3.4, 0.05), goldMaterial(0.07));
    star.position.z = -1.6;
    rig.add(star);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6fb6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
    halo.scale.setScalar(12); halo.position.z = -2.2; rig.add(halo);
    const ringA = createEnergyRing(RING_R + 0.85, 0.016, 0xecd08a);
    const ringB = createEnergyRing(RING_R + 1.25, 0.012, 0x6fe8d8);
    ringB.material.uniforms.uSpeed.value = -0.05;
    rig.add(ringA.mesh, ringB.mesh);

    // L-misbaha (kat-dour 7awl Z)
    const beadsG = new THREE.Group();
    rig.add(beadsG);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.028, 8, 220),
      new THREE.MeshStandardMaterial({ color: 0xe6c15a, metalness: 0.95, roughness: 0.25, emissive: 0x3a2604, emissiveIntensity: 0.6 }));
    beadsG.add(cord);

    const matDone = goldMaterial(); matDone.emissive = new THREE.Color(0x7a540c); matDone.emissiveIntensity = 0.75;
    const matNext = new THREE.MeshStandardMaterial({ color: 0x0f6b4c, metalness: 0.55, roughness: 0.16, emissive: 0x05301f, emissiveIntensity: 0.65 });
    const matNow = new THREE.MeshStandardMaterial({ color: 0xfffaf0, metalness: 0.85, roughness: 0.08, emissive: 0xffc94a, emissiveIntensity: 1.9 });
    const matSep = new THREE.MeshStandardMaterial({ color: 0x9efcf0, metalness: 0.9, roughness: 0.12, emissive: 0x1e8779, emissiveIntensity: 1.2 });
    const matCap = goldMaterial();

    const beadGeo = new THREE.SphereGeometry(0.235, 26, 20); beadGeo.scale(1, 0.84, 1);
    const capGeo = new THREE.CylinderGeometry(0.07, 0.13, 0.05, 12);
    const sepGeo = new THREE.OctahedronGeometry(0.22, 0); sepGeo.scale(0.8, 1.5, 0.8);

    const beads: { g: THREE.Group; body: THREE.Mesh; slot: number }[] = [];
    for (let j = 0; j < BEADS; j++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(beadGeo, matNext);
      g.add(body);
      if (!low) {
        const c1 = new THREE.Mesh(capGeo, matCap); c1.position.y = 0.2;
        const c2 = new THREE.Mesh(capGeo, matCap); c2.position.y = -0.2; c2.rotation.z = Math.PI;
        g.add(c1, c2);
      }
      beadsG.add(g);
      beads.push({ g, body, slot: slotOf(j) });
    }
    const place = (o: THREE.Object3D, slot: number) => {
      const a = -Math.PI / 2 + slot * STEP;
      o.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
      o.rotation.set(0, 0, a);
    };
    beads.forEach((b) => place(b.g, b.slot));
    for (const s of [11, 23]) { const m = new THREE.Mesh(sepGeo, matSep); place(m, s); beadsG.add(m); }
    // Chahid (l-imam) + sh-chrachef: kay-khrej l-berra mn d-dayra
    const imam = new THREE.Group();
    place(imam, 35);
    const imamBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.62, 16), matCap);
    imamBody.rotation.z = -Math.PI / 2; imamBody.position.x = 0.38;
    const imamTip = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 16), matSep);
    imamTip.rotation.z = -Math.PI / 2; imamTip.position.x = 0.85;
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1b8a64, metalness: 0.3, roughness: 0.55, emissive: 0x0a3a2a, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
    tassel.rotation.z = Math.PI / 2; tassel.position.x = 1.42;
    imam.add(imamBody, imamTip, tassel);
    beadsG.add(imam);

    // L-bab d-dow (fix, l-ta7t dyal d-dayra)
    const gate = new THREE.Group();
    gate.position.set(0, -RING_R, 0.05);
    const g1 = createEnergyRing(0.48, 0.02, 0xfff4d6);
    const g2 = createEnergyRing(0.62, 0.014, 0x6fe8d8); g2.material.uniforms.uSpeed.value = -0.12;
    const gateHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe299, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
    gateHalo.scale.setScalar(2.4);
    gate.add(g1.mesh, g2.mesh, gateHalo);
    rig.add(gate);
    gateLight.position.set(0, -RING_R, 1.2);
    rig.add(gateLight);

    // ---- Kadrage: l-misbaha kat-t7ett f west dyal "stage" (machi l-écran kaml) ----
    let W = 1, H = 1;
    const layout = () => {
      W = mount.clientWidth || 1; H = mount.clientHeight || 1;
      renderer.setSize(W, H, false);
      const m = mount.getBoundingClientRect(), s = stage.getBoundingClientRect();
      const cx = s.left - m.left + s.width / 2, cy = s.top - m.top + s.height / 2;
      const fit = Math.max(120, Math.min(s.width, s.height) * 0.86);
      const D = 2 * (RING_R + 1.5);
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.set(0, 0, (D * H) / (2 * tan * fit));
      camera.aspect = W / H;
      camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      camera.updateProjectionMatrix();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(mount); ro.observe(stage);

    // ---- Boucle ----
    // FPS dyal l-écran (60 / 90 / 120 Hz; f 144 Hz+ frame mn jouj) — 9bel plafond 90 = ghir 60 fps f écran 120 Hz
    const gov = createFrameGovernor({ maxFps: 120, dprMax, dprMin, setDpr: (v) => { renderer.setPixelRatio(v); particles.material.uniforms.uPixelRatio.value = v; } });
    gov.reset();
    let raf = 0, t = 0, vis = live.current.phase, lastCyc = -1;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) { gov.reset(now); return; }
      const dt = Math.min(gov.tick(now), 0.1);
      if (!dt) return;
      t += dt;
      const L = live.current, d = drag.current;
      // Spring: l-phase visuelle kat-tbe3 l-phase l-7a9i9iya (reset = snap)
      if (L.phase < vis - SLOTS) vis = L.phase;
      vis += (L.phase - vis) * (1 - Math.exp(-(reduce ? 30 : 11) * dt));
      beadsG.rotation.z = -vis * STEP;

      // Alwan: li t-sebb7ou = dheb · daba = jawhara · jayin = zmerrod
      if (L.cyc !== lastCyc) {
        lastCyc = L.cyc;
        beads.forEach((b, j) => { b.body.material = j < L.cyc ? matDone : j === L.cyc ? matNow : matNext; });
      }
      L.pulse *= Math.exp(-5 * dt);
      L.round *= Math.exp(-1.6 * dt);
      const cur = beads[L.cyc];
      beads.forEach((b) => b.g.scale.setScalar(1));
      if (cur) cur.g.scale.setScalar(1.35 + L.pulse * 0.28);
      matDone.emissiveIntensity = 0.75 + L.round * 2.2;

      // Breath: d-dayra kat-tnaffes
      L.breathT += dt;
      const br = L.breath ? 1 + 0.045 * Math.sin((L.breathT / 8) * Math.PI * 2 - Math.PI / 2) : 1;
      rig.scale.setScalar(br * (1 + L.pulse * 0.012));

      if (!reduce) {
        d.rot = Math.max(-0.7, Math.min(0.7, d.rot + d.vel));
        d.vel *= Math.exp(-4 * dt);
        d.rot *= Math.exp(-0.9 * dt);
        rig.rotation.x = -0.32 + Math.sin(t * 0.31) * 0.05;
        rig.rotation.y = d.rot + Math.sin(t * 0.23) * 0.1;
        star.rotation.z = -t * 0.04;
      } else rig.rotation.x = -0.3;

      g1.material.uniforms.uTime.value = t; g2.material.uniforms.uTime.value = t;
      ringA.material.uniforms.uTime.value = t; ringB.material.uniforms.uTime.value = t;
      gate.scale.setScalar(1 + L.pulse * 0.25);
      gateHalo.material.opacity = 0.55 + L.pulse * 0.4;
      gateLight.intensity = 14 + L.pulse * 40;
      halo.material.opacity = 0.3 + L.round * 0.5;
      key.intensity = 110 + L.pulse * 60;
      if (floor) { floor.material.uniforms.uTime.value = t; floor.material.uniforms.uPulseT.value = Math.min(1, 1 - L.pulse / 2.2); }
      particles.material.uniforms.uTime.value = t;
      particles.material.uniforms.uRise.value += dt * (1 + L.pulse * 4);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      disposeScene(scene);
      glowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [open, tier]);

  if (typeof document === "undefined") return null;

  const cyc = count % BEADS;
  const bead = count === 0 ? 0 : cyc === 0 ? BEADS : cyc;
  const goal = target > 0 ? target : 0;
  const inGoal = goal ? (count % goal === 0 && count > 0 ? goal : count % goal) : count;
  const pct = goal ? inGoal / goal : bead / BEADS;
  const round = goal ? Math.floor(count / goal) : Math.floor(count / BEADS);
  const textSize = (arText.length < 40 ? 2.7 : arText.length < 120 ? 2.15 : arText.length < 260 ? 1.75 : 1.5) * fontScale;
  const kicker = mode === "tasbih" ? t("adhkar.misbaha") : title ?? t("dua.title");

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div ref={rootRef} className={styles.root} dir={lang === "ar" ? "rtl" : "ltr"}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
          role="dialog" aria-modal="true" aria-label={kicker}>
          <div ref={mountRef} className={styles.canvas} aria-hidden />
          <div className={styles.veil} aria-hidden />

          {/* ---- L-fo9 ---- */}
          <motion.header className={styles.top} initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <button className={styles.close} onClick={onClose} aria-label={t("common.close")}><X size={20} /></button>
            <div className={styles.titles}>
              <span>{t("focus.kicker")}</span>
              <strong>{kicker}</strong>
            </div>
            <div className={styles.tools}>
              <button className={`${styles.tool} ${breathOn ? styles.toolOn : ""}`} onClick={() => setBreathOn((v) => !v)} aria-pressed={breathOn} title={t("focus.breath")}>
                <Wind size={17} /><span>{t("focus.breath")}</span>
              </button>
              <button className={`${styles.tool} ${soundOn ? styles.toolOn : ""}`} onClick={() => setSoundOn((v) => !v)} aria-pressed={soundOn} title={t("focus.sound")} aria-label={t("focus.sound")}>
                {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </button>
              {onReset && <button className={styles.tool} onClick={onReset} title={t("adhkar.reset")} aria-label={t("adhkar.reset")}><RotateCcw size={17} /></button>}
              <button className={`${styles.tool} ${styles.hideSm}`} onClick={toggleFull} title={t("focus.full")} aria-label={t("focus.full")}>
                {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
            </div>
          </motion.header>

          {/* ---- L-misbaha (zone dyal t-tasbi7) ---- */}
          <div ref={stageRef} className={styles.stage} role="button" tabIndex={-1} aria-label={t("focus.tap")}>
            <AnimatePresence>
              {breathOn && (
                <motion.div key={breathIn ? "in" : "out"} className={styles.breath} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  <i className={breathIn ? styles.bIn : styles.bOut} /> {t(breathIn ? "focus.inLong" : "focus.outLong")}
                </motion.div>
              )}
            </AnimatePresence>
            <div className={styles.core}>
              <svg className={styles.arc} viewBox="0 0 100 100" aria-hidden>
                <circle cx="50" cy="50" r="46" className={styles.arcBg} />
                <circle cx="50" cy="50" r="46" className={styles.arcFg} pathLength={100} style={{ strokeDashoffset: 100 - pct * 100 }} />
              </svg>
              <motion.strong key={count} className={styles.num} initial={{ scale: 1.22, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 24 }}>
                {count.toLocaleString("fr-FR")}
              </motion.strong>
              <span className={styles.goal} dir="ltr">{goal ? <>/ {goal}</> : <InfinityIcon size={16} />}</span>
              <small className={styles.beadLbl}>{t("focus.bead", { i: bead })}{round > 0 && <> · {t("focus.round", { n: round + 1 })}</>}</small>
              {count > 0 && <span key={`r${count}`} className={styles.ripple} aria-hidden />}
            </div>
            <p className={styles.hint}>{t("focus.hint")}</p>
          </div>

          {/* ---- Codex: n-nass ---- */}
          <motion.section className={styles.codex} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <div className={styles.codexHead}>
              {source ? <span className={styles.src}>{source}</span> : <span className={styles.src}>{kicker}</span>}
              {position && <span className={styles.pos}>{t("focus.of", { i: position.i, n: position.n })}</span>}
              <div className={styles.font} title={t("focus.text")}>
                <button onClick={() => setFontScale((s) => Math.max(0.7, +(s - 0.1).toFixed(2)))} aria-label="A-"><Minus size={13} /></button>
                <button onClick={() => setFontScale((s) => Math.min(1.6, +(s + 0.1).toFixed(2)))} aria-label="A+"><Plus size={13} /></button>
              </div>
            </div>
            <div className={styles.text}>
              <AnimatePresence mode="wait">
                <motion.div key={arText} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.4 }}>
                  <p className={`quran-text ${styles.ar}`} style={{ fontSize: `calc(${textSize}rem * var(--fk, 1))` }}>{arText}</p>
                  {trText && <p className={styles.tr}>{trText}</p>}
                </motion.div>
              </AnimatePresence>
            </div>
            {mode === "tasbih" && onPhraseChange && (
              <div className={styles.phrases} dir="rtl">
                {MISBAHA_PHRASES.map((p) => (
                  <button key={p.id} className={`quran-text ${phraseId === p.id ? styles.on : ""}`} onClick={() => onPhraseChange(p.id)}>{p.ar}</button>
                ))}
              </div>
            )}
            <div className={styles.strip} aria-hidden>
              {Array.from({ length: BEADS }, (_, i) => <i key={i} className={`${i < bead ? styles.sOn : ""} ${i === bead - 1 ? styles.sNow : ""} ${i === 10 || i === 21 ? styles.sSep : ""}`} />)}
            </div>
          </motion.section>

          {/* ---- L-ta7t: objectif, compteurs, boutons ---- */}
          <motion.footer className={styles.dock} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.24, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <div className={styles.side}>
              {onTargetChange ? (
                <div className={styles.targets} role="group" aria-label={t("focus.target")}>
                  {TARGETS.map((n) => (
                    <button key={n} className={target === n ? styles.on : ""} onClick={() => onTargetChange(n)} aria-pressed={target === n}>
                      {n === 0 ? <InfinityIcon size={14} /> : n}
                    </button>
                  ))}
                </div>
              ) : <span className={styles.goalTag}>{t("focus.target")} · {goal || "∞"}</span>}
              {mode === "tasbih" && (
                <div className={styles.kpis}>
                  <span><b>{rounds}</b>{t("adhkar.misbaha.rounds")}</span>
                  {total !== undefined && <span><b>{total.toLocaleString()}</b>{t("adhkar.misbaha.total")}</span>}
                </div>
              )}
            </div>
            <div className={styles.actions}>
              {(onPrev || onNext) && <button className={styles.nav} onClick={onPrev} disabled={!onPrev} aria-label={t("adhkar.prev")}><ChevronLeft size={22} className={styles.flip} /></button>}
              <button className={styles.tap} onClick={step}>
                <span className={styles.tapRing} style={{ ["--p" as string]: pct }} aria-hidden />
                <b dir="ltr">+1</b>
              </button>
              {(onPrev || onNext) && <button className={styles.nav} onClick={onNext} disabled={!onNext} aria-label={t("adhkar.next")}><ChevronRight size={22} className={styles.flip} /></button>}
            </div>
          </motion.footer>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
