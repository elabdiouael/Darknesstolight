"use client";

// Mode focus "Khalwa" (adhkar · misbaha · dou'a) — v2
//  - Misbaha 3D DAYRA: 33 7abba + 2 fwasel (ba3d 11 w 22) + chahid b sh-chrachef, kat-dour f l-west dyal l-écran.
//    Kol tasbi7a = l-misbaha kat-dour b 7abba (spring) w l-7abba kat-douz mn "l-bab" d-dow l-ta7t.
//  - L-3add kbir f qalb l-misbaha (HTML), l-ktaba f "codex" 3la jenb (PC) wla l-ta7t (tilifoun).
//  - Tasbi7: click / lamsa f l-misbaha · swipe l-ta7t · molette · Espace / Entrée / ↓
//  - Tanaffous (4s / 4s), plein écran, wake lock, taille dyal l-khatt. Bla sawt (t-tasbi7 sakit).
//  - 4 anwa3 dyal tasabi7 (jawhar / kahraman / khachab / billawr) w kol nou3 b l-lon dyalo (misbahaStyle).
//  - Tilifoun: n-nass t-twil (Ayat al-Kursi...) kay-khod blassa kbira w l-misbaha kat-sghar; scroll b fade + sahm.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import {
  ChevronDown, ChevronLeft, ChevronRight, Infinity as InfinityIcon, Maximize2, Minimize2, Minus, Palette, Plus, RotateCcw, ScrollText,
  SlidersHorizontal, Timer, Wind, X,
} from "lucide-react";
import {
  CAM_VIEWS, FATIMA_SEQ, FOCUS_MOTIONS, FocusMotion, CamView, NUM_SIZES, PACES, VIB_LEVELS, VibLevel, useFocusPrefs, vibLevel, vibrateFor,
} from "@/lib/focusPrefs";
import {
  applyStudioEnvironment, createEnergyRing, createGirihFloor, createGlowTexture, createNourParticles,
  createRubElHizbGeometry, disposeScene, goldMaterial,
} from "@/lib/three/nour3d";
import { BEAD_KINDS, BeadSwatch, colorOf, kindDef, TASBIH_THEMES, TasbihThemeDef, themeVars, useMisbahaStyle } from "@/lib/misbahaStyle";
import { DictKey } from "@/i18n/dictionaries";
import { BEADS, buildMisbaha, RING_R, SLOTS, STEP, slotOf } from "./misbaha3d";
import { holdNour, triggerWarp } from "@/lib/three/nourMood";
import { usePerf } from "@/lib/perf";
import { useI18n } from "@/i18n/I18nProvider";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { PhraseFilter, PhraseGroups, phrasesOf, useCenterActive } from "@/components/features/adhkar/PhraseGroups/PhraseGroups";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { createFrameGovernor } from "@/lib/three/frameGovernor";
import styles from "./FocusSanctuary3D.module.css";


const TARGETS = [33, 99, 100, 1000, 0];
/** Phase (b slots) li khassha tkoun f l-bab l-count hada */
const phaseOf = (count: number) => Math.floor(count / BEADS) * SLOTS + slotOf(count % BEADS);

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
  /** Tasbi7 Fatima: tbeddel t-tasbi7a w l-objectif f de9a (33 · 33 · 34) */
  onChain?: (phrase: string, target: number) => void;
  onTap: () => void;
  onReset?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
}

export const FocusSanctuary3D = ({
  open, mode, arText, trText, source, title, position, count, target = 33, rounds = 0, total,
  phraseId, onPhraseChange, onTargetChange, onChain, onTap, onReset, onPrev, onNext, onClose,
}: FocusSanctuaryProps) => {
  const { t, lang } = useI18n();
  const { tier } = usePerf();
  const celebrate = useCelebrate();
  const mountRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const [breathOn, setBreathOn] = useState(false);
  const [breathIn, setBreathIn] = useState(true);
  const [fontScale, setFontScale] = useState(1);
  const [full, setFull] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [optsOpen, setOptsOpen] = useState(false);
  // Options dyal l-Sanctuaire (persistés): vibration, ichara 33, lamsa f ay blassa, 3add tanazouli, chrono, tasbi7 Fatima, rythme, camera, effets, Zen...
  const { prefs: fp, set: setFp } = useFocusPrefs();
  const chainOn = fp.chain && mode === "tasbih" && !!onChain;
  const fmt = (n: number) => n.toLocaleString(fp.arDigits ? "ar-EG" : "fr-FR");

  // Style dyal l-misbaha: n-nou3 kay-3awd ybni l-7abbat, l-lon kay-tbeddel f blasto (bla ma n-3awdou l-scène)
  const { style: beadStyle, color: beadColor, theme } = useMisbahaStyle();
  const styleRef = useRef({ kind: beadStyle.kind, color: beadColor, theme });
  const misbahaApi = useRef<{ rebuild: () => void; recolor: (hex: string) => void; retheme: (d: TasbihThemeDef) => void } | null>(null);
  useEffect(() => {
    const prev = styleRef.current;
    styleRef.current = { kind: beadStyle.kind, color: beadColor, theme };
    if (prev.kind !== beadStyle.kind) misbahaApi.current?.rebuild();
    else if (prev.color !== beadColor) misbahaApi.current?.recolor(beadColor);
    if (prev.theme.id !== theme.id) misbahaApi.current?.retheme(theme);
  }, [beadStyle.kind, beadColor, theme]);

  // N-nass: scroll dakhel l-codex b fade fo9 / ta7t ghir mli kayn ma y-t9ra
  const textRef = useRef<HTMLDivElement>(null);
  const textInRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ up: false, down: false });
  // Majmou3a dyal t-tasbi7at f l-codex: kat-bda b l-majmou3a dyal t-tasbi7a l-m-khtara
  const [grp, setGrp] = useState<PhraseFilter>(() => MISBAHA_PHRASES.find((p) => p.id === phraseId)?.g ?? "all");
  const stripRef = useCenterActive(`${grp}:${phraseId}`);
  useEffect(() => {
    const g = MISBAHA_PHRASES.find((p) => p.id === phraseId)?.g;
    if (g) setGrp((cur) => (cur === "all" || cur === g ? cur : g));
  }, [phraseId]);
  useEffect(() => {
    const el = textRef.current;
    if (!open || !el) return;
    el.scrollTop = 0;
    const upd = () => {
      const up = el.scrollTop > 4, down = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
      setMore((m) => (m.up === up && m.down === down ? m : { up, down }));
    };
    upd();
    el.addEventListener("scroll", upd, { passive: true });
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    if (textInRef.current) ro.observe(textInRef.current);
    return () => { el.removeEventListener("scroll", upd); ro.disconnect(); };
  }, [open, arText, trText, fontScale]);

  // Pont m3a l-boucle 3D (bla re-render)
  const live = useRef({ phase: phaseOf(count), cyc: count % BEADS, pulse: 0, round: 0, breath: false, breathT: 0,
    view: fp.view as CamView, motion: fp.motion as FocusMotion, particles: fp.particles, floor: fp.floor });
  useEffect(() => {
    const L = live.current;
    L.view = fp.view; L.motion = fp.motion; L.particles = fp.particles; L.floor = fp.floor;
  }, [fp.view, fp.motion, fp.particles, fp.floor]);

  // Tasbi7 Fatima: mli l-objectif kay-kmel (round), n-douzou l t-tasbi7a li moraha (33 subhan -> 33 hamd -> 34 takbir)
  const lastRounds = useRef(rounds);
  useEffect(() => {
    const prev = lastRounds.current;
    lastRounds.current = rounds;
    if (!chainOn || rounds <= prev) return;
    const i = FATIMA_SEQ.findIndex((x) => x.id === phraseId);
    const nx = FATIMA_SEQ[(i + 1) % FATIMA_SEQ.length];
    onChain?.(nx.id, nx.target);
  }, [rounds, chainOn, phraseId, onChain]);
  const toggleChain = () => {
    const on = !fp.chain;
    setFp({ chain: on });
    if (on && onChain) onChain(FATIMA_SEQ[0].id, FATIMA_SEQ[0].target);
  };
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

  // Jalsa: chrono + 3add dyal had l-jalsa (l-rythme) — kay-bda mn l-lamsa l-loula
  const sess = useRef({ t0: 0, n: 0, lastAt: 0 });
  const [, setSessTick] = useState(0);
  useEffect(() => { if (open) sess.current = { t0: 0, n: 0, lastAt: 0 }; }, [open]);
  useEffect(() => {
    if (!open || !fp.timer) return;
    const id = setInterval(() => { if (sess.current.t0) setSessTick((v) => v + 1); }, 1000);
    return () => clearInterval(id);
  }, [open, fp.timer]);

  const step = useCallback(() => {
    const S = sess.current, nowT = performance.now();
    // Anti double-tap: lamsa tanya f a9all mn 180 ms = ghalat
    if (fp.guard && nowT - S.lastAt < 180) return;
    S.lastAt = nowT;
    if (!S.t0) S.t0 = Date.now();
    S.n++;
    const next = count + 1;
    const round = (target > 0 && next % target === 0) || (target === 0 && next % BEADS === 0);
    const mark = !round && fp.mark33 && next % 33 === 0;
    const L = live.current;
    L.pulse = round ? 2.2 : mark ? 1.9 : 1.2;
    if (round) L.round = 1;
    if (round) {
      vibrateFor(fp, "round");
      const r = stageRef.current?.getBoundingClientRect();
      celebrate(r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : {});
      triggerWarp(0.6);
    } else if (mark) {
      vibrateFor(fp, "mark");
      triggerWarp(0.25);
    } else vibrateFor(fp, "tap");
    onTap();
  }, [count, target, celebrate, onTap, fp]);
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

  // Option "lamsa f ay blassa": click f l-écran kamel = +1 (bla l-boutons / l-panneaux / l-misbaha li 3endha l-handler dyalha)
  const panelOpen = useRef(false);
  panelOpen.current = optsOpen || styleOpen;
  useEffect(() => {
    if (!open || !fp.tapAnywhere) return;
    const root = rootRef.current;
    if (!root) return;
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el || panelOpen.current || window.getSelection()?.toString()) return;
      if (el.closest("button, a, input, select, textarea, label, header, [role='tablist']")) return;
      // Panneau (options / style) dakhel l-Sanctuaire (l-Sanctuaire b rasso role=dialog)
      const d = el.closest("[role='dialog']");
      if (d && d !== root && root.contains(d)) return;
      if (stageRef.current?.contains(el)) return;
      stepRef.current();
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [open, fp.tapAnywhere]);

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
      try { el.setPointerCapture?.(e.pointerId); } catch { /* pointer machi actif */ }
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
      // MSAA f Max (high): GPU dyal iPhone / Android (tile-based) kay-dirouh f l-puce bla bezzaf d l-kolfa -> 7rouf
      // l-7abbat w d-dayra mlsin (9bel: bla MSAA f tilifoun + résolution 1.25x = "graphique na9es").
      // Medium: MSAA ghir f écran DPR sghir (kima kan).
      renderer = new THREE.WebGLRenderer({ antialias: tier === "high" || (!low && window.devicePixelRatio < 1.5), alpha: true, powerPreference: "high-performance" });
    } catch { mount.parentElement?.classList.add(styles.noGl); return; }
    // Résolution adaptative (governor): Max = 7atta 2.25x (écran Retina = 7add), medium = 1.5x; kat-hbet ghir ila l-fps ta7
    const dprMax = Math.min(window.devicePixelRatio, lite ? 1.5 : 2.25);
    const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
    const dprMin = Math.min(dprMax, lite ? 1 : phone ? 1.25 : 1.5);
    renderer.setPixelRatio(dprMax);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    applyStudioEnvironment(renderer, scene);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

    const amb = new THREE.AmbientLight(0x2a5f7a, 0.7); scene.add(amb);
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

    // L-misbaha (kat-dour 7awl Z): 7abbat b InstancedMesh (misbaha3d.ts) — n-nou3 w l-lon mn styleRef
    const beadsG = new THREE.Group();
    rig.add(beadsG);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.028, 8, low ? 120 : 220),
      new THREE.MeshStandardMaterial({ color: 0xe6c15a, metalness: 0.95, roughness: 0.25, emissive: 0x3a2604, emissiveIntensity: 0.6 }));
    beadsG.add(cord);

    const matDone = goldMaterial(); matDone.emissive = new THREE.Color(0x7a540c); matDone.emissiveIntensity = 0.75;
    const matNow = new THREE.MeshStandardMaterial({ color: 0xfffaf0, metalness: 0.85, roughness: 0.08, emissive: 0xffc94a, emissiveIntensity: 1.9 });
    const build = () => buildMisbaha(styleRef.current.kind, styleRef.current.color, { low, matDone, matNow });
    let mis = build();
    beadsG.add(mis.group);
    let lastCyc = -1;
    misbahaApi.current = {
      rebuild: () => { beadsG.remove(mis.group); mis.dispose(); mis = build(); beadsG.add(mis.group); lastCyc = -1; },
      recolor: (hex) => mis.setColor(hex),
      retheme: (d) => applyTheme(d),
    };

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

    // Ambiance (theme): alwan dyal d-dow, l-hala w l-7al9at (bla ma n-3awdou l-scène)
    const applyTheme = (d: TasbihThemeDef) => {
      amb.color.setHex(d.amb); key.color.setHex(d.key); rim.color.setHex(d.rim);
      gateLight.color.setHex(d.gate); gateHalo.material.color.setHex(d.gate); halo.material.color.setHex(d.halo);
      ringA.material.uniforms.uColor.value.setHex(d.ringA); ringB.material.uniforms.uColor.value.setHex(d.ringB);
      g2.material.uniforms.uColor.value.setHex(d.ringB);
      if (floor) floor.material.uniforms.uColor.value.setHex(d.ringA === 0xecd08a ? 0xd4af37 : d.ringA);
    };
    applyTheme(styleRef.current.theme);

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
    const gov = createFrameGovernor({ maxFps: 120, dprMax, dprMin, start: phone ? (lite ? 1.25 : 2) : undefined, memoKey: lite ? undefined : "ltd.gov.misbaha.v2", setDpr: (v) => { renderer.setPixelRatio(v); particles.material.uniforms.uPixelRatio.value = v; } });
    gov.reset();
    let raf = 0, t = 0, mt = 0, vis = live.current.phase;
    let baseX = live.current.view === "front" ? -0.04 : live.current.view === "top" ? -0.78 : -0.32;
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

      // Alwan: li t-sebb7ou = dheb · daba = jawhara · jayin = l-lon dyal n-nou3
      if (L.cyc !== lastCyc) { lastCyc = L.cyc; mis.setCycle(L.cyc); }
      L.pulse *= Math.exp(-5 * dt);
      L.round *= Math.exp(-1.6 * dt);
      mis.now.scale.setScalar(1.35 + L.pulse * 0.28);
      matDone.emissiveIntensity = 0.75 + L.round * 2.2;

      // Breath: d-dayra kat-tnaffes
      L.breathT += dt;
      const br = L.breath ? 1 + 0.045 * Math.sin((L.breathT / 8) * Math.PI * 2 - Math.PI / 2) : 1;
      rig.scale.setScalar(br * (1 + L.pulse * 0.012));

      // Camera (Face / Inclinée / Plongée) + 7araka (calme / normal / vivant)
      const tiltX = L.view === "front" ? -0.04 : L.view === "top" ? -0.78 : -0.32;
      const mk = L.motion === "calm" ? 0.35 : L.motion === "alive" ? 1.8 : 1;
      baseX += (tiltX - baseX) * (1 - Math.exp(-4 * dt));
      mt += dt * mk;
      if (!reduce) {
        d.rot = Math.max(-0.7, Math.min(0.7, d.rot + d.vel));
        d.vel *= Math.exp(-4 * dt);
        d.rot *= Math.exp(-0.9 * dt);
        rig.rotation.x = baseX + Math.sin(mt * 0.31) * 0.05 * mk;
        rig.rotation.y = d.rot + Math.sin(mt * 0.23) * 0.1 * mk;
        star.rotation.z = -mt * 0.04;
      } else rig.rotation.x = baseX;
      particles.points.visible = L.particles;
      if (floor) floor.mesh.visible = L.floor;

      g1.material.uniforms.uTime.value = t; g2.material.uniforms.uTime.value = t;
      ringA.material.uniforms.uTime.value = t; ringB.material.uniforms.uTime.value = t;
      gate.scale.setScalar(1 + L.pulse * 0.25);
      gateHalo.material.opacity = 0.55 + L.pulse * 0.4;
      gateLight.intensity = 14 + L.pulse * 40;
      halo.material.opacity = 0.3 + L.round * 0.5;
      key.intensity = 110 + L.pulse * 60;
      if (floor) { floor.material.uniforms.uTime.value = mt; floor.material.uniforms.uPulseT.value = Math.min(1, 1 - L.pulse / 2.2); }
      particles.material.uniforms.uTime.value = mt;
      particles.material.uniforms.uRise.value += dt * (mk + L.pulse * 4);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      misbahaApi.current = null;
      beadsG.remove(mis.group);
      mis.dispose();
      matDone.dispose(); matNow.dispose();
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
  // 3add tanazouli: ch7al ba9i f had d-dawra (0 = kmelt)
  const left = fp.countdown && goal ? goal - inGoal : null;
  const sEl = sess.current.t0 ? Math.max(0, Math.floor((Date.now() - sess.current.t0) / 1000)) : 0;
  const sessClock = `${Math.floor(sEl / 60)}:${String(sEl % 60).padStart(2, "0")}`;
  const sessRate = sEl >= 10 ? Math.round((sess.current.n / sEl) * 60) : null;
  const textSize = (arText.length < 40 ? 2.7 : arText.length < 120 ? 2.15 : arText.length < 260 ? 1.75 : 1.5) * fontScale;
  const kicker = mode === "tasbih" ? t("adhkar.misbaha") : title ?? t("dua.title");
  // N-nass twil (Ayat al-Kursi, ad3iya...): f tilifoun l-codex kay-khod l-ktar mn l-écran w l-misbaha kat-sghar
  const long = arText.length + (trText?.length ?? 0) * 0.5 > 140;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div ref={rootRef} className={styles.root} dir={lang === "ar" ? "rtl" : "ltr"} data-long={long ? "" : undefined} data-zen={fp.zen ? "" : undefined} style={themeVars(theme)}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}
          role="dialog" aria-modal="true" aria-label={kicker}>
          <div ref={mountRef} className={styles.canvas} aria-hidden />
          <div className={styles.veil} aria-hidden />
          {fp.dim > 0 && <div className={styles.dim} style={{ opacity: fp.dim }} aria-hidden />}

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
              <button className={`${styles.tool} ${fp.timer ? styles.toolOn : ""}`} onClick={() => setFp({ timer: !fp.timer })}
                aria-pressed={fp.timer} title={t("focus.opt.timer")} aria-label={t("focus.opt.timer")}>
                <Timer size={17} />
              </button>
              {onReset && <button className={styles.tool} onClick={onReset} title={t("adhkar.reset")} aria-label={t("adhkar.reset")}><RotateCcw size={17} /></button>}
              <button className={`${styles.tool} ${styles.hideSm}`} onClick={toggleFull} title={t("focus.full")} aria-label={t("focus.full")}>
                {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
              <button className={`${styles.tool} ${styles.optBtn} ${optsOpen ? styles.toolOn : ""}`} onClick={() => setOptsOpen(true)} title={t("focus.opts")} aria-label={t("focus.opts")}>
                <SlidersHorizontal size={17} />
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
                <circle cx="50" cy="50" r="46" className={styles.arcGlow} pathLength={100} style={{ strokeDashoffset: 100 - pct * 100 }} />
                <circle cx="50" cy="50" r="46" className={styles.arcFg} pathLength={100} style={{ strokeDashoffset: 100 - pct * 100 }} />
              </svg>
              {fp.pace > 0 && <i className={styles.pace} style={{ animationDuration: `${fp.pace}s` }} aria-hidden />}
              <motion.strong key={count} className={styles.num} style={{ ["--numk" as string]: fp.numSize }} initial={{ scale: 1.22, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 24 }}>
                {fmt(left ?? count)}
              </motion.strong>
              <span className={styles.goal} dir="ltr">{left != null ? <>{t("focus.left")}</> : goal ? <>/ {fmt(goal)}</> : <InfinityIcon size={16} />}</span>
              <small className={styles.beadLbl}>{t("focus.bead", { i: bead })}{round > 0 && <> · {t("focus.round", { n: round + 1 })}</>}</small>
              {fp.timer && (
                <span className={styles.chrono} dir="ltr" aria-live="off">
                  <Timer size={12} aria-hidden /> {sessClock}{sessRate != null && <> · {fmt(sessRate)}{t("focus.perMin")}</>}
                </span>
              )}
              {count > 0 && <span key={`r${count}`} className={`${styles.ripple} ${fp.mark33 && goal > 33 && count % 33 === 0 && count % goal !== 0 ? styles.rippleMark : ""}`} aria-hidden />}
            </div>
            <p className={styles.hint}>{t("focus.hint")}</p>
            <button className={styles.styleBtn} onClick={() => setStyleOpen(true)} aria-label={t("misbaha.style")} title={t("misbaha.style")}>
              <i className={styles.styleDot} data-kind={beadStyle.kind} style={{ ["--c" as string]: beadColor }} aria-hidden />
              <Palette size={16} />
            </button>
          </div>

          {/* ---- Codex: n-nass ---- */}
          <motion.section className={styles.codex} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <div className={styles.codexHead}>
              {position ? <span className={styles.pos}>{t("focus.of", { i: position.i, n: position.n })}</span>
                : chainOn ? <span className={`${styles.src} ${styles.chainTag}`}>{t("focus.chainStep", { i: Math.max(1, FATIMA_SEQ.findIndex((x) => x.id === phraseId) + 1) })}</span>
                : <span className={styles.src}>{kicker}</span>}
              <div className={styles.font} title={t("focus.text")}>
                <button onClick={() => setFontScale((s) => Math.max(0.7, +(s - 0.1).toFixed(2)))} aria-label="A-"><Minus size={13} /></button>
                <button onClick={() => setFontScale((s) => Math.min(1.6, +(s + 0.1).toFixed(2)))} aria-label="A+"><Plus size={13} /></button>
              </div>
            </div>
            <div className={styles.textWrap} data-up={more.up ? "" : undefined} data-down={more.down ? "" : undefined}>
              <div ref={textRef} className={styles.text}>
                <div ref={textInRef}>
                  <AnimatePresence mode="wait">
                    <motion.div key={arText} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.4 }}>
                      <p className={`quran-text ${styles.ar}`} style={{ fontSize: `calc(${textSize}rem * var(--fk, 1))` }}>{arText}</p>
                      {trText && fp.showTr && <p className={styles.tr}>{trText}</p>}
                      {source && <p className={styles.srcLine} dir="auto"><ScrollText size={13} aria-hidden /> <span>{source}</span></p>}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              {more.down && (
                <button className={styles.moreBtn} onClick={() => textRef.current?.scrollBy({ top: textRef.current.clientHeight * 0.7, behavior: "smooth" })} aria-label={t("focus.more")}>
                  <ChevronDown size={16} />
                </button>
              )}
            </div>
            {mode === "tasbih" && onPhraseChange && (
              <>
                <PhraseGroups value={grp} onPick={setGrp} compact />
                <div ref={stripRef} className={styles.phrases} dir="rtl">
                  {phrasesOf(grp).map((p) => (
                    <button key={p.id} aria-pressed={phraseId === p.id} className={`quran-text ${phraseId === p.id ? styles.on : ""}`} onClick={() => onPhraseChange(p.id)}>{p.ar}</button>
                  ))}
                </div>
              </>
            )}
            {mode === "tasbih" && (
              <div className={styles.strip} aria-hidden>
                {Array.from({ length: BEADS }, (_, i) => <i key={i} className={`${i < bead ? styles.sOn : ""} ${i === bead - 1 ? styles.sNow : ""} ${i === 10 || i === 21 ? styles.sSep : ""}`} />)}
              </div>
            )}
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

          <AnimatePresence>
            {styleOpen && <StylePicker key="style" onClose={() => setStyleOpen(false)} />}
            {optsOpen && (
              <OptionsPanel key="opts" onClose={() => setOptsOpen(false)} canChain={mode === "tasbih" && !!onChain} onToggleChain={toggleChain}
                target={target} onTargetChange={onTargetChange} />
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

/* ============ Options dyal l-Sanctuaire ============ */
const Seg = <T extends string | number | boolean>({ value, items, onPick, label }: { value: T; items: { v: T; l: string }[]; onPick: (v: T) => void; label: string }) => (
  <div className={styles.seg} role="radiogroup" aria-label={label}>
    {items.map((it) => (
      <button key={String(it.v)} type="button" role="radio" aria-checked={value === it.v} className={value === it.v ? styles.segOn : ""} onClick={() => onPick(it.v)}>{it.l}</button>
    ))}
  </div>
);
const Switch = ({ on, onToggle, label, hint }: { on: boolean; onToggle: () => void; label: string; hint?: string }) => (
  <button type="button" role="switch" aria-checked={on} className={styles.sw} onClick={onToggle}>
    <span className={styles.swTxt}><b>{label}</b>{hint && <small>{hint}</small>}</span>
    <i className={on ? styles.swOn : ""} aria-hidden />
  </button>
);
/** Panneau dyal l-options. host = m-7loul mn l-misbaha 2D (portal f body): ghir options dyal t-tasbi7 (bla l-mchhed 3D) */
export const OptionsPanel = ({ onClose, canChain = false, onToggleChain, target = 0, onTargetChange, host }: {
  onClose: () => void; canChain?: boolean; onToggleChain?: () => void; target?: number; onTargetChange?: (n: number) => void; host?: boolean;
}) => {
  const { t, lang } = useI18n();
  const { prefs: fp, set } = useFocusPrefs();
  const [goal, setGoal] = useState(target > 0 ? String(target) : "");
  const scene = !host;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const pickVib = (v: VibLevel) => {
    const next = v === "off" ? { haptic: false } : { haptic: true, vib: v };
    set(next);
    if (v !== "off") vibrateFor({ ...fp, ...next }, "mark");
  };
  const body = (
    <>
      <motion.div className={styles.pickScrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden />
      <motion.div className={`${styles.picker} ${styles.opts}`} role="dialog" aria-label={t(host ? "misbaha.opts" : "focus.opts")}
        initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        <div className={styles.pickHead}>
          <strong>{t(host ? "misbaha.opts" : "focus.opts")}</strong>
          <button className={styles.pickClose} onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        </div>

        {/* ---- Lamsa & vibration ---- */}
        <h4 className={styles.optSec}>{t("focus.sec.touch")}</h4>
        <span className={styles.pickLabel}>{t("focus.opt.vib")}</span>
        <Seg label={t("focus.opt.vib")} value={vibLevel(fp)} onPick={pickVib} items={VIB_LEVELS.map((v) => ({ v, l: t(`focus.vib.${v}` as DictKey) }))} />
        <div className={styles.swGrid}>
          <Switch on={fp.mark33} onToggle={() => set({ mark33: !fp.mark33 })} label={t("focus.opt.mark33")} hint={t("focus.opt.mark33Hint")} />
          <Switch on={fp.guard} onToggle={() => set({ guard: !fp.guard })} label={t("focus.opt.guard")} hint={t("focus.opt.guardHint")} />
          {scene && <Switch on={fp.tapAnywhere} onToggle={() => set({ tapAnywhere: !fp.tapAnywhere })} label={t("focus.opt.anywhere")} hint={t("focus.opt.anywhereHint")} />}
        </div>

        {/* ---- L-3addad ---- */}
        <h4 className={styles.optSec}>{t("focus.sec.counter")}</h4>
        <span className={styles.pickLabel}>{t("focus.opt.display")}</span>
        <Seg label={t("focus.opt.display")} value={fp.countdown} onPick={(v) => set({ countdown: v })}
          items={[{ v: false, l: t("focus.disp.up") }, { v: true, l: t("focus.disp.left") }]} />
        <span className={styles.pickLabel}>{t("focus.opt.numSize")}</span>
        <Seg label={t("focus.opt.numSize")} value={fp.numSize} onPick={(v) => set({ numSize: v })}
          items={NUM_SIZES.map((v, i) => ({ v: v as number, l: t((["focus.size.s", "focus.size.m", "focus.size.l"] as DictKey[])[i]) }))} />
        <div className={styles.swGrid}>
          <Switch on={fp.arDigits} onToggle={() => set({ arDigits: !fp.arDigits })} label={t("focus.opt.digits")} hint="٠١٢٣ · ٣٣" />
          {scene && <Switch on={fp.timer} onToggle={() => set({ timer: !fp.timer })} label={t("focus.opt.timer")} hint={t("focus.opt.timerHint")} />}
          {scene && <Switch on={fp.showTr} onToggle={() => set({ showTr: !fp.showTr })} label={t("focus.opt.tr")} />}
        </div>

        {scene && canChain && onToggleChain && <Switch on={fp.chain} onToggle={onToggleChain} label={t("focus.opt.chain")} hint={t("focus.opt.chainHint")} />}
        {scene && onTargetChange && (
          <form className={styles.goalForm} onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(goal)); if (n > 0 && n <= 100000) onTargetChange(n); }}>
            <label htmlFor="focus-goal">{t("focus.opt.goal")}</label>
            <input id="focus-goal" type="number" inputMode="numeric" min={1} max={100000} value={goal} placeholder="70" onChange={(e) => setGoal(e.target.value)} />
            <button type="submit" className="btn-gold" disabled={!goal}>OK</button>
          </form>
        )}

        {scene && (
          <>
            <span className={styles.pickLabel}>{t("focus.opt.pace")}</span>
            <Seg label={t("focus.opt.pace")} value={fp.pace} onPick={(v) => set({ pace: v })}
              items={PACES.map((v, i) => ({ v: v as number, l: t((["focus.pace.off", "focus.pace.slow", "focus.pace.mid", "focus.pace.fast"] as DictKey[])[i]) }))} />

            {/* ---- L-mchhed ---- */}
            <h4 className={styles.optSec}>{t("focus.sec.scene")}</h4>
            <span className={styles.pickLabel}>{t("focus.opt.view")}</span>
            <Seg label={t("focus.opt.view")} value={fp.view} onPick={(v) => set({ view: v })} items={CAM_VIEWS.map((v) => ({ v, l: t(`focus.view.${v}` as DictKey) }))} />
            <span className={styles.pickLabel}>{t("focus.opt.motion")}</span>
            <Seg label={t("focus.opt.motion")} value={fp.motion} onPick={(v) => set({ motion: v })} items={FOCUS_MOTIONS.map((v) => ({ v, l: t(`focus.motion.${v}` as DictKey) }))} />

            <div className={styles.swGrid}>
              <Switch on={fp.particles} onToggle={() => set({ particles: !fp.particles })} label={t("focus.opt.particles")} />
              <Switch on={fp.floor} onToggle={() => set({ floor: !fp.floor })} label={t("focus.opt.floor")} />
              <Switch on={fp.zen} onToggle={() => set({ zen: !fp.zen })} label={t("focus.opt.zen")} hint={t("focus.opt.zenHint")} />
            </div>

            <label className={styles.range}>
              <span className={styles.pickLabel}>{t("focus.opt.dim")} · <em>{Math.round(fp.dim * 100)}%</em></span>
              <input type="range" min={0} max={0.7} step={0.05} value={fp.dim} onChange={(e) => set({ dim: Number(e.target.value) })} />
            </label>
          </>
        )}
      </motion.div>
    </>
  );
  return host ? createPortal(<div className={styles.pickHost} dir={lang === "ar" ? "rtl" : "ltr"}>{body}</div>, document.body) : body;
};

/* ============ Ikhtiyar dyal l-misbaha: 4 anwa3 + l-lon dyal kol nou3 + ambiance ============
   host: m-7loul mn l-misbaha 2D (portal f body, fixed) — machi dakhel l-Sanctuaire */
export const StylePicker = ({ onClose, host }: { onClose: () => void; host?: boolean }) => {
  const { t, lang } = useI18n();
  const { style, setKind, setColor, theme, setTheme } = useMisbahaStyle();
  const kind = style.kind;
  const current = colorOf(style);
  const def = kindDef(kind);
  const nm = (sw: BeadSwatch) => sw.name[lang] ?? sw.name.fr;
  const isPreset = def.swatches.some((sw) => sw.color === current);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const body = (
    <>
      <motion.div className={styles.pickScrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden />
      <motion.div className={styles.picker} role="dialog" aria-label={t("misbaha.styleTitle")}
        initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        <div className={styles.pickHead}>
          <strong>{t("misbaha.styleTitle")}</strong>
          <button className={styles.pickClose} onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <span className={styles.pickLabel}>{t("misbaha.kind")}</span>
        <div className={styles.kinds} role="radiogroup" aria-label={t("misbaha.kind")}>
          {BEAD_KINDS.map((k) => (
            <button key={k.id} role="radio" aria-checked={kind === k.id} className={`${styles.kind} ${kind === k.id ? styles.kindOn : ""}`} onClick={() => setKind(k.id)}>
              <span className={styles.kindArt} data-kind={k.id} style={{ ["--c" as string]: colorOf(style, k.id) }} aria-hidden><i /><i /><i /></span>
              <span className={styles.kindName}>{t(`misbaha.kind.${k.id}` as DictKey)}</span>
            </button>
          ))}
        </div>
        <span className={styles.pickLabel}>{t("misbaha.color")} · <em>{isPreset ? nm(def.swatches.find((sw) => sw.color === current)!) : t("misbaha.custom")}</em></span>
        <div className={styles.swatches} role="radiogroup" aria-label={t("misbaha.color")}>
          {def.swatches.map((sw) => (
            <button key={sw.color} role="radio" aria-checked={current === sw.color} title={nm(sw)} aria-label={nm(sw)}
              className={`${styles.swatch} ${current === sw.color ? styles.swatchOn : ""}`} style={{ ["--c" as string]: sw.color }}
              onClick={() => setColor(kind, sw.color)} />
          ))}
          <label className={`${styles.swatch} ${styles.custom} ${!isPreset ? styles.swatchOn : ""}`} style={!isPreset ? { ["--c" as string]: current } : undefined} title={t("misbaha.custom")}>
            <Plus size={15} aria-hidden />
            <input type="color" value={current} onChange={(e) => setColor(kind, e.target.value)} aria-label={t("misbaha.custom")} />
          </label>
        </div>
        <span className={styles.pickLabel}>{t("misbaha.theme")} · <em>{theme.name[lang] ?? theme.name.fr}</em></span>
        <div className={styles.themes} role="radiogroup" aria-label={t("misbaha.theme")}>
          {TASBIH_THEMES.map((d) => (
            <button key={d.id} role="radio" aria-checked={theme.id === d.id} title={d.name[lang] ?? d.name.fr}
              className={`${styles.theme} ${theme.id === d.id ? styles.themeOn : ""}`} style={themeVars(d)} onClick={() => setTheme(d.id)}>
              <span className={styles.themeArt} aria-hidden><i style={{ ["--c" as string]: current }} /></span>
              <span className={styles.themeName}>{d.name[lang] ?? d.name.fr}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </>
  );
  return host ? createPortal(<div className={styles.pickHost} dir={lang === "ar" ? "rtl" : "ltr"}>{body}</div>, document.body) : body;
};
