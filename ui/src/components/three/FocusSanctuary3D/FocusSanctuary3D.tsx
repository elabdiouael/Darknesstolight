"use client";

// Mode focus "Khalwa" (adhkar · misbaha · dou'a) — v3
//  - T-tasbi7 l-7a9i9i: m7tout 3la sejjada / rkham / khchab / rmel (wla kay-3oum f l-fada2), wla m3ell9.
//    L-7abbat m-lass9in, w fragh wa7ed f l-khit: kol tasbi7a = 7abba kat-zle9 f l-fragh w kat-dreb f li 9belha.
//  - Tasbi7: lamsa · JER l-7abba l-ta7t b l-asbe3 (kat-tbe3 yeddik) · molette · Espace / Entrée / ↓
//    Doz b l-asbe3 3la l-khit -> kay-t7errek b mouja; f l-khwa -> kat-dour l-camera.
//  - Suivi (tasbih): 3add l-yawm f d-dock + panneau nhar / simana / chhar / 3am (TasbihStats).
//  - Perf: ga3 l-7abbat f draw call wa7ed, l-matrices kay-t-7esbou ghir mli chi 7aja kat-t7errek, bla shadow map.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import * as THREE from "three";
import {
  BarChart3, ChevronDown, ChevronLeft, ChevronRight, Infinity as InfinityIcon, Maximize2, Minimize2, Minus, Palette, Plus, RotateCcw, ScrollText,
  SlidersHorizontal, Timer, Wind, X,
} from "lucide-react";
import {
  CAM_VIEWS, FATIMA_SEQ, FOCUS_MOTIONS, FocusMotion, CamView, NUM_SIZES, PACES, VIB_LEVELS, VibLevel, useFocusPrefs, vibLevel, vibrateFor,
} from "@/lib/focusPrefs";
import {
  applyStudioEnvironment, createEnergyRing, createGirihFloor, createGlowTexture, createNourParticles,
  createRubElHizbGeometry, disposeScene, goldMaterial,
} from "@/lib/three/nour3d";
import { isStill } from "@/lib/motionPref";
import { BEAD_KINDS, BeadKind, BeadSwatch, colorOf, kindDef, TASBIH_THEMES, TasbihThemeDef, themeVars, useMisbahaStyle } from "@/lib/misbahaStyle";
import { DictKey } from "@/i18n/dictionaries";
import { BEADS, POSES, createFlow, createStrand } from "@/lib/misbaha/strand";
import { SURFACES, SURFACE_SIZE, SurfaceId, paintSurface } from "@/lib/misbaha/surfaces";
import { useTasbihLog } from "@/lib/tasbihStats";
import { dayKey } from "@/lib/adhkarStore";
import { TasbihStats } from "@/components/features/adhkar/TasbihStats/TasbihStats";
import { beadLights, buildMisbaha } from "./misbaha3d";
import { bakeThumb } from "./bake";
import { holdNour, triggerWarp } from "@/lib/three/nourMood";
import { usePerf } from "@/lib/perf";
import { useI18n } from "@/i18n/I18nProvider";
import { MISBAHA_PHRASES } from "@/lib/adhkar";
import { PhraseFilter, PhraseGroups, phrasesOf, useCenterActive } from "@/components/features/adhkar/PhraseGroups/PhraseGroups";
import { useCelebrate } from "@/components/common/Celebration/Celebration";
import { createFrameGovernor, fullDpr } from "@/lib/three/frameGovernor";
import styles from "./FocusSanctuary3D.module.css";


const TARGETS = [33, 99, 100, 1000, 0];
const RING_R = 3;
/** Texture dyal l-blassa: rsem + dow dyal l-fanous f l-west (m-tboukh -> material Basic, 0 7sab dyal dow) */
const surfaceTexture = (id: Exclude<SurfaceId, "space">, th: TasbihThemeDef, scale: number) => {
  const src = paintSurface(id, th, scale), rug = SURFACE_SIZE[id].rug, fr = rug ? Math.round(src.height * 0.026) : 0;
  const c = document.createElement("canvas"); c.width = src.width; c.height = src.height + fr * 2;
  const g = c.getContext("2d")!, w = c.width, h = c.height;
  if (fr) { // Chrachef dyal z-zerbiya
    g.strokeStyle = "#cdb98f"; g.lineWidth = Math.max(1, w / 420);
    for (let i = 0; i <= 120; i++) { const x = (i / 120) * w, d = Math.sin(i * 12.9) * w * 0.004; g.beginPath(); g.moveTo(x, fr + 2); g.lineTo(x + d, fr * 0.12); g.moveTo(x, h - fr - 2); g.lineTo(x - d, h - fr * 0.12); g.stroke(); }
  }
  g.drawImage(src, 0, fr);
  g.globalCompositeOperation = "source-atop";
  const R = (w / SURFACE_SIZE[id].world[0]) * 7.4, q = g.createRadialGradient(w * 0.47, h * 0.47, 0, w / 2, h / 2, R);
  q.addColorStop(0, "rgba(255,226,170,0.13)"); q.addColorStop(0.36, "rgba(120,80,30,0.05)"); q.addColorStop(0.66, "rgba(0,0,0,0.42)"); q.addColorStop(1, "rgba(0,0,0,0.86)");
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  if (!rug) { // Bla 7wachi: kay-doub f d-dlam
    g.globalCompositeOperation = "destination-in";
    const f = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.49);
    f.addColorStop(0, "#000"); f.addColorStop(1, "transparent"); g.fillStyle = f; g.fillRect(0, 0, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, k: h / src.height };
};

/** Ch7al mn 7abba t-sebb7at f had d-dawra */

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
  const { style: beadStyle, color: beadColor, theme, pose, surface } = useMisbahaStyle();
  const styleRef = useRef({ kind: beadStyle.kind, color: beadColor, theme, pose, surface });
  const misbahaApi = useRef<{
    rebuild: () => void; recolor: (hex: string) => void; retheme: (d: TasbihThemeDef) => void; replace: () => void;
    /** Pixel (client) -> no9ta 3la l-blassa; kay-rejje3 l-masafa mn l-khit */
    touch: (x: number, y: number) => number;
    /** Masafa l l-7abba l-jaya */
    grab: (x: number, y: number) => number;
    /** Kan-7errkou l-khit f blasst l-asbe3 (daf3a b px) */
    strum: (x: number, y: number, dx: number, dy: number) => void;
  } | null>(null);
  useEffect(() => {
    const prev = styleRef.current;
    styleRef.current = { kind: beadStyle.kind, color: beadColor, theme, pose, surface };
    if (prev.kind !== beadStyle.kind) misbahaApi.current?.rebuild();
    else if (prev.color !== beadColor) misbahaApi.current?.recolor(beadColor);
    if (prev.theme.id !== theme.id) misbahaApi.current?.retheme(theme);
    if (prev.pose !== pose || prev.surface !== surface) misbahaApi.current?.replace();
  }, [beadStyle.kind, beadColor, theme, pose, surface]);

  // Suivi (ghir f misbaha: tma kol 7abba kat-tsejjel)
  const track = mode === "tasbih" && !!phraseId;
  const { log } = useTasbihLog();
  const today = log?.[dayKey()] ?? {};
  const todayAll = Object.values(today).reduce((a, b) => a + (b || 0), 0);
  const [statsOpen, setStatsOpen] = useState(false);

  // N-nass: scroll dakhel l-codex b fade fo9 / ta7t ghir mli kayn ma y-t9ra
  const textRef = useRef<HTMLDivElement>(null);
  const textInRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ up: false, down: false });
  // Majmou3a dyal t-tasbi7at f l-codex: kat-bda b l-majmou3a dyal t-tasbi7a l-m-khtara
  const [grp, setGrp] = useState<PhraseFilter>(() => MISBAHA_PHRASES.find((p) => p.id === phraseId)?.g ?? "all");
  const stripRef = useCenterActive(`${grp}:${phraseId}`);
  const [seenPhrase, setSeenPhrase] = useState(phraseId);
  if (seenPhrase !== phraseId) {
    setSeenPhrase(phraseId);
    const g = MISBAHA_PHRASES.find((p) => p.id === phraseId)?.g;
    if (g && grp !== "all" && grp !== g) setGrp(g);
  }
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
  const [flow] = useState(() => createFlow(count));
  const live = useRef({ stepped: false, pulse: 0, round: 0, breath: false, breathT: 0,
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
    flow.set(count, L.stepped); // tasbi7a = dima l-9eddam; reset / tbeddil = kat-rje3
    L.stepped = false;
  }, [count, flow]);
  useEffect(() => { live.current.breath = breathOn; }, [breathOn]);

  // Plein écran "app": nkhbbiw l-header, bla scroll, warp, wake lock
  useEffect(() => {
    if (!open) return;
    triggerWarp(1.2);
    // L-overlay opaque kay-ghatti l-background 3D: n-wqfouh (jouj WebGL f nefs l-wa9t = fps ta7 f tilifoun)
    const releaseBg = holdNour(true);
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
  const [clock, setClock] = useState({ s: 0, n: 0 });
  useEffect(() => { if (open) sess.current = { t0: 0, n: 0, lastAt: 0 }; }, [open]);
  useEffect(() => {
    if (!open || !fp.timer) return;
    const id = setInterval(() => { const S = sess.current; setClock({ s: S.t0 ? Math.max(0, Math.floor((Date.now() - S.t0) / 1000)) : 0, n: S.n }); }, 1000);
    return () => clearInterval(id);
  }, [open, fp.timer]);

  const step = useCallback(() => {
    const S = sess.current, nowT = performance.now();
    // Anti double-tap: lamsa tanya f a9all mn 180 ms = ghalat
    if (fp.guard && nowT - S.lastAt < 180) return false;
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
    L.stepped = true;
    onTap();
    return true;
  }, [count, target, celebrate, onTap, fp]);
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; }, [step]);

  const panelOpen = useRef(false);
  useEffect(() => { panelOpen.current = optsOpen || styleOpen || statsOpen; }, [optsOpen, styleOpen, statsOpen]);

  // Clavier
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select") || panelOpen.current) return;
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

  // Interaction: lamsa = +1 · jer l-7abba (l-ta7t) = kat-tbe3 l-asbe3 · 3la l-khit = mouja · ofo9i = kat-dour
  const drag = useRef({ rot: 0, vel: 0 });
  const grabY = useRef(0);
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;
    const PULL = 74; // px dyal l-jer l 7abba wa7da
    let down = false, how: "" | "pull" | "turn" = "", x0 = 0, y0 = 0, lx = 0, ly = 0, acc = 0, ux = 0, uy = 1, near = false, onBead = false, wheelAt = 0;
    const onDown = (e: PointerEvent) => {
      if (down || (e.target as HTMLElement).closest("button")) return;
      down = true; how = ""; x0 = lx = e.clientX; y0 = ly = e.clientY; acc = 0;
      near = (misbahaApi.current?.touch(lx, ly) ?? 9) < 0.62; onBead = (misbahaApi.current?.grab(lx, ly) ?? 9) < 0.95;
      try { el.setPointerCapture?.(e.pointerId); } catch { /* pointer machi actif */ }
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly, tx = e.clientX - x0, ty = e.clientY - y0;
      lx = e.clientX; ly = e.clientY;
      if (!how) {
        if (Math.hypot(tx, ty) < 9) return;
        // Chedditi l-7abba l-jaya: jerrha f ay jiha. Blassa khra: 3amoudi = jer, ofo9i = kat-dour
        how = onBead || Math.abs(ty) > Math.abs(tx) * 0.8 ? "pull" : "turn";
        const n = Math.hypot(tx, ty);
        if (onBead) { ux = tx / n; uy = ty / n; } else { ux = 0; uy = ty < 0 ? -1 : 1; }
      }
      if (near) misbahaApi.current?.strum(lx, ly, dx, dy);
      if (how === "turn") { if (!near) drag.current.vel = dx * 0.006; return; }
      acc = Math.max(-0.25, acc + (dx * ux + dy * uy) / PULL);
      if (acc >= 1) { acc -= 1; if (stepRef.current()) flow.commit(); }
      flow.pull(Math.max(0, Math.min(0.94, acc)));
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (e.type !== "pointercancel" && (!how || (how === "pull" && acc > 0.42)) && stepRef.current()) { if (how) flow.commit(); }
      else if (how === "pull") flow.release();
    };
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
  }, [open, flow]);

  // ==================== Scène Three.js: misbaha dayra ====================
  useEffect(() => {
    if (!open) return;
    const mount = mountRef.current, stage = stageRef.current;
    if (!mount || !stage) return;
    const low = tier === "low", lite = tier !== "high";
    const reduce = isStill();

    let renderer: THREE.WebGLRenderer;
    try {
      // MSAA f Max (high): GPU dyal iPhone / Android (tile-based) kay-dirouh f l-puce bla bezzaf d l-kolfa -> 7rouf
      // l-7abbat w d-dayra mlsin (9bel: bla MSAA f tilifoun + résolution 1.25x = "graphique na9es").
      // Medium: MSAA ghir f écran DPR sghir (kima kan).
      renderer = new THREE.WebGLRenderer({ antialias: tier === "high" || (!low && window.devicePixelRatio < 1.5), alpha: true, powerPreference: "high-performance" });
    } catch { mount.parentElement?.classList.add(styles.noGl); return; }
    // Résolution adaptative (governor): 7ta l r-résolution l-kamla dyal l-écran (nefs l-9a3ida d ga3 l-mechahid: fullDpr); kat-hbet ghir ila l-fps ta7
    const phone = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
    const dprMax = fullDpr(mount.clientWidth, mount.clientHeight, phone ? 3.4e6 : 4.8e6);
    const dprMin = Math.min(dprMax, lite ? 1 : phone ? 1.25 : 1.5);
    renderer.setPixelRatio(dprMax);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const env = applyStudioEnvironment(renderer, scene);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);

    const { amb, key, rim } = beadLights();
    scene.add(amb, key, rim);
    const gateLight = new THREE.PointLight(0xffd36b, 6, 4);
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

    // L-misbaha: khit + 7abbat (misbaha3d.ts), l-7araka mn strand.ts
    const strand = createStrand();
    const build = () => buildMisbaha(styleRef.current.kind, styleRef.current.color, { low, env });
    let mis = build(), dirty = true;
    rig.add(mis.group);
    let hx = RING_R, hy = RING_R;
    const sp = { x: 0, y: 0, z: 0, tx: 1, ty: 0 };
    let ground: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null;
    const nail = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14).scale(1, 1, 1.3), goldMaterial());
    rig.add(nail);
    const dropGround = () => { if (!ground) return; rig.remove(ground); ground.geometry.dispose(); ground.material.map?.dispose(); ground.material.dispose(); ground = null; };
    const setPlace = (repaint: boolean) => {
      const { pose: ps, surface: sf, theme: th } = styleRef.current;
      hx = ps === "hang" ? 2.6 : ps === "laid" ? 3.08 : RING_R; hy = ps === "hang" ? 2.75 : ps === "laid" ? 2.92 : RING_R;
      const cy = ps === "hang" ? 0.95 : 0.42; // blassa l-ta7t l chahid w ch-chorraba
      strand.setPose(ps, hx, hy, cy);
      nail.visible = ps === "hang"; nail.position.set(0, hy + cy + 0.02, 0.22);
      mis.setSurface(sf !== "space", ps);
      dirty = true;
      if (repaint) {
        dropGround();
        if (sf !== "space") {
          const [gw, gh] = SURFACE_SIZE[sf].world, { t, k } = surfaceTexture(sf, th, low ? 0.6 : 1);
          ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh * k), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
          ground.renderOrder = -3;
          rig.add(ground);
        }
      }
      star.visible = halo.visible = ringA.mesh.visible = ringB.mesh.visible = sf === "space";
      g1.mesh.visible = g2.mesh.visible = sf === "space";
    };

    // Dow ta7t l-7abba d daba
    const gate = new THREE.Group();
    const g1 = createEnergyRing(0.48, 0.02, 0xfff4d6);
    const g2 = createEnergyRing(0.62, 0.014, 0x6fe8d8); g2.material.uniforms.uSpeed.value = -0.12;
    const gateHalo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffe299, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7, toneMapped: false }));
    gateHalo.scale.setScalar(2.3); gateHalo.renderOrder = -2;
    gate.add(g1.mesh, g2.mesh, gateHalo, gateLight);
    gateLight.position.set(0, 0, 1.1);
    rig.add(gate);

    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4(), hit = new THREE.Vector3(), flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.2);
    const pick = (x: number, y: number) => {
      const m = mount.getBoundingClientRect();
      ndc.set(((x - m.left) / m.width) * 2 - 1, 1 - ((y - m.top) / m.height) * 2);
      ray.setFromCamera(ndc, camera); ray.ray.applyMatrix4(inv.copy(rig.matrixWorld).invert());
      return ray.ray.intersectPlane(flat, hit);
    };
    misbahaApi.current = {
      rebuild: () => { rig.remove(mis.group); mis.dispose(); mis = build(); mis.setGlow(styleRef.current.theme.gate); rig.add(mis.group); setPlace(false); },
      recolor: (hex) => mis.setColor(hex),
      retheme: (d) => { applyTheme(d); setPlace(true); },
      replace: () => { setPlace(true); layout(); },
      touch: (x, y) => { const h = pick(x, y); return h ? strand.nearest(h.x, h.y)[1] : 9; },
      grab: (x, y) => { const h = pick(x, y), k = flow.next; if (!h || !k) return 9; strand.at(strand.along(k, flow.p[k]), sp); return Math.hypot(h.x - sp.x, h.y - sp.y); },
      strum: (x, y, dx, dy) => {
        const h = pick(x, y); if (!h) return;
        const [s, d] = strand.nearest(h.x, h.y);
        if (d < 0.8) strand.kick(s, Math.max(-14, Math.min(14, dx)) * 0.16, Math.max(-14, Math.min(14, -dy)) * 0.16, 0.25, 2.4);
      },
    };

    // Ambiance (theme): alwan dyal d-dow, l-hala w l-7al9at (bla ma n-3awdou l-scène)
    const applyTheme = (d: TasbihThemeDef) => {
      amb.color.setHex(d.amb); key.color.setHex(d.key); rim.color.setHex(d.rim);
      mis.setGlow(d.gate); gateLight.color.setHex(d.gate); gateHalo.material.color.setHex(d.gate); amb.color.lerp(new THREE.Color(0xffffff), 0.55); halo.material.color.setHex(d.halo);
      ringA.material.uniforms.uColor.value.setHex(d.ringA); ringB.material.uniforms.uColor.value.setHex(d.ringB);
      g2.material.uniforms.uColor.value.setHex(d.ringB);
      if (floor) floor.material.uniforms.uColor.value.setHex(d.ringA === 0xecd08a ? 0xd4af37 : d.ringA);
    };
    applyTheme(styleRef.current.theme);
    setPlace(true);

    // ---- Kadrage: l-misbaha kat-t7ett f west dyal "stage" (machi l-écran kaml) ----
    // L-blassa jdida (panneau tkemmech, kboura d l-écran) kat-tji b lin: hadaf hna, l-boucle kat-l7e9 3lih
    let W = 1, H = 1, snap = true;
    const cam = { x: 0, y: 0, z: 0 }, camT = { x: 0, y: 0, z: 0 };
    const aimCam = () => { camera.position.z = cam.z; camera.setViewOffset(W, H, cam.x, cam.y, W, H); };
    const layout = () => {
      const w0 = W, h0 = H;
      W = mount.clientWidth || 1; H = mount.clientHeight || 1;
      renderer.setSize(W, H, false);
      const m = mount.getBoundingClientRect(), s = stage.getBoundingClientRect();
      const cx = s.left - m.left + s.width / 2, cy = s.top - m.top + s.height / 2;
      const fit = Math.max(120, phone ? Math.min(s.width, s.height * 1.04) : Math.min(s.width, s.height) * 0.86);
      const D = 2 * (RING_R + (styleRef.current.surface === "space" ? 1.4 : 0.95));
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.aspect = W / H;
      camT.x = W / 2 - cx; camT.y = H / 2 - cy; camT.z = (D * H) / (2 * tan * fit);
      if (snap || reduce || w0 !== W || h0 !== H) { Object.assign(cam, camT); aimCam(); snap = false; }
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(mount); ro.observe(stage);

    // ---- Boucle ----
    // FPS dyal l-écran (60 / 90 / 120 Hz; f 144 Hz+ frame mn jouj) — 9bel plafond 90 = ghir 60 fps f écran 120 Hz
    const gov = createFrameGovernor({ maxFps: 120, dprMax, dprMin, start: phone ? (lite ? 1.25 : 2) : lite ? 1.5 : 2.25, memoKey: lite ? undefined : "ltd.gov.misbaha.v2", setDpr: (v) => { renderer.setPixelRatio(v); particles.material.uniforms.uPixelRatio.value = v; } });
    gov.reset();
    let raf = 0, t = 0, mt = 0;
    const tiltOf = (v: CamView) => (v === "front" ? -0.05 : v === "top" ? -0.76 : styleRef.current.pose === "hang" ? -0.14 : -0.36);
    let baseX = tiltOf(live.current.view);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) { gov.reset(now); return; }
      const dt = Math.min(gov.tick(now), 0.1);
      if (!dt) return;
      t += dt;
      const L = live.current, d = drag.current;
      // Ghir l-7abba kat-zle9 l blasstha (chahid tabet); mli kat-lmes: mouja khfifa f l-khit
      const moving = !flow.resting;
      if (reduce && !flow.held) flow.jump();
      const landed = flow.step(dt);
      if (landed && !reduce) {
        const s = strand.along(landed, 1);
        strand.at(s, sp);
        strand.kick(s, -sp.tx * 0.5 + sp.ty * 0.45, -sp.ty * 0.5 - sp.tx * 0.45, 0.25, 1.8);
        L.pulse = Math.max(L.pulse, 0.7);
      }
      if (strand.step(dt) || moving || dirty) { mis.place(strand, flow); if (dirty) gate.position.set(mis.nowPos.x, mis.nowPos.y, 0.03); dirty = false; }
      mis.sway(dt, t, reduce ? 0 : 1);
      L.pulse *= Math.exp(-5 * dt);
      L.round *= Math.exp(-1.6 * dt);
      mis.boost(L.round * 0.7);
      // D-dow kay-tbe3 l-7abba b lin
      const gk = reduce ? 1 : 1 - Math.exp(-11 * dt);
      gate.position.x += (mis.nowPos.x - gate.position.x) * gk; gate.position.y += (mis.nowPos.y - gate.position.y) * gk; gate.position.z = 0.03;

      if (Math.abs(cam.x - camT.x) + Math.abs(cam.y - camT.y) + Math.abs(cam.z - camT.z) > 0.02) {
        const ck = 1 - Math.exp(-9 * dt);
        cam.x += (camT.x - cam.x) * ck; cam.y += (camT.y - cam.y) * ck; cam.z += (camT.z - cam.z) * ck; aimCam();
      }

      // Breath: d-dayra kat-tnaffes
      L.breathT += dt;
      const br = L.breath ? 1 + 0.045 * Math.sin((L.breathT / 8) * Math.PI * 2 - Math.PI / 2) : 1;
      rig.scale.setScalar(br * (1 + L.pulse * 0.012));

      // Camera (Face / Inclinée / Plongée) + 7araka (calme / normal / vivant)
      const tiltX = tiltOf(L.view), still = ground ? 0.4 : 1;
      const mk = L.motion === "calm" ? 0.35 : L.motion === "alive" ? 1.8 : 1;
      baseX += (tiltX - baseX) * (1 - Math.exp(-4 * dt));
      mt += dt * mk;
      if (!reduce) {
        d.rot = Math.max(-0.7, Math.min(0.7, d.rot + d.vel));
        d.vel *= Math.exp(-4 * dt);
        d.rot *= Math.exp(-0.9 * dt);
        rig.rotation.x = baseX + Math.sin(mt * 0.31) * 0.05 * mk * still;
        rig.rotation.y = d.rot + Math.sin(mt * 0.23) * 0.1 * mk * still;
        star.rotation.z = -mt * 0.04;
      } else rig.rotation.x = baseX;
      particles.points.visible = L.particles;
      if (floor) floor.mesh.visible = L.floor && !ground;

      g1.material.uniforms.uTime.value = t; g2.material.uniforms.uTime.value = t;
      ringA.material.uniforms.uTime.value = t; ringB.material.uniforms.uTime.value = t;
      gateHalo.scale.setScalar(2.3 + L.pulse * 0.7);
      gateHalo.material.opacity = 0.55 + L.pulse * 0.4;
      gateLight.intensity = 4 + L.pulse * 9;
      halo.material.opacity = 0.3 + L.round * 0.5;
      key.intensity = 2 + L.pulse * 0.35;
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
      rig.remove(mis.group);
      mis.dispose();
      dropGround();
      env.dispose();
      disposeScene(scene);
      glowTex.dispose();
      renderer.dispose(); renderer.forceContextLoss(); // bla had l-khtwa iOS kay-khelli l-canvas f l-mémoire 7ta y-doz l-GC
      renderer.domElement.remove();
    };
  }, [open, tier, flow]);

  if (typeof document === "undefined") return null;

  const cyc = count % BEADS;
  const bead = count === 0 ? 0 : cyc === 0 ? BEADS : cyc;
  const goal = target > 0 ? target : 0;
  const inGoal = goal ? (count % goal === 0 && count > 0 ? goal : count % goal) : count;
  const pct = goal ? inGoal / goal : bead / BEADS;
  const round = goal ? Math.floor(count / goal) : Math.floor(count / BEADS);
  // 3add tanazouli: ch7al ba9i f had d-dawra (0 = kmelt)
  const left = fp.countdown && goal ? goal - inGoal : null;
  const sEl = clock.s;
  const sessClock = `${Math.floor(sEl / 60)}:${String(sEl % 60).padStart(2, "0")}`;
  const sessRate = sEl >= 10 ? Math.round((clock.n / sEl) * 60) : null;
  const textSize = (arText.length < 40 ? 2.7 : arText.length < 120 ? 2.15 : arText.length < 260 ? 1.75 : 1.5) * fontScale;
  const kicker = mode === "tasbih" ? t("adhkar.misbaha") : title ?? t("dua.title");
  // N-nass twil (Ayat al-Kursi, ad3iya...): f tilifoun l-codex kay-khod l-ktar mn l-écran w l-misbaha kat-sghar
  const long = arText.length + (trText?.length ?? 0) * 0.5 > 140;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div ref={rootRef} className={styles.root} dir={lang === "ar" ? "rtl" : "ltr"} data-long={long ? "" : undefined} data-zen={fp.zen ? "" : undefined} data-mini={fp.mini && !long ? "" : undefined} data-pose={pose} style={themeVars(theme)}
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
              <button className={`${styles.tool} ${styles.hideSm} ${fp.timer ? styles.toolOn : ""}`} onClick={() => setFp({ timer: !fp.timer })}
                aria-pressed={fp.timer} title={t("focus.opt.timer")} aria-label={t("focus.opt.timer")}>
                <Timer size={17} />
              </button>
              {track && (
                <button className={`${styles.tool} ${styles.statBtn} ${statsOpen ? styles.toolOn : ""}`} onClick={() => setStatsOpen(true)} title={t("focus.stats")} aria-label={`${t("focus.stats")} · ${t("focus.today")} ${fmt(todayAll)}`}>
                  <BarChart3 size={17} /><b dir="ltr">{fmt(todayAll)}</b>
                </button>
              )}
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
              <motion.strong key={count} className={styles.num} style={{ ["--numk" as string]: fp.numSize }} initial={{ y: "0.2em", opacity: 0.25 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}>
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
            <p className={styles.hint}>{t("focus.hintPull")}</p>
            <button className={styles.styleBtn} onClick={() => setStyleOpen(true)} aria-label={t("misbaha.style")} title={t("misbaha.style")}>
              <i className={styles.styleDot} data-kind={beadStyle.kind} style={{ ["--c" as string]: beadColor }} aria-hidden />
              <Palette size={16} />
            </button>
          </div>

          {/* ---- Codex: n-nass ---- */}
          <motion.section className={styles.codex} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <button type="button" className={styles.grab} aria-expanded={!fp.mini} aria-label={t(fp.mini ? "focus.more2" : "focus.less")}
              onPointerDown={(e) => { grabY.current = e.clientY; }}
              onClick={(e) => { const dy = e.detail ? e.clientY - grabY.current : 0; setFp({ mini: Math.abs(dy) > 10 ? dy > 0 : !fp.mini }); }}><i aria-hidden /></button>
            <div className={`${styles.codexHead} ${mode === "tasbih" && !position && !chainOn ? styles.headBare : ""}`}>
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
              <div className={styles.lib}>
                <PhraseGroups value={grp} onPick={setGrp} compact />
                <div ref={stripRef} className={styles.phrases} dir="rtl">
                  {phrasesOf(grp).map((p) => (
                    <button key={p.id} aria-pressed={phraseId === p.id} className={`quran-text ${phraseId === p.id ? styles.on : ""}`} onClick={() => onPhraseChange(p.id)}>{p.ar}{track && (today[p.id] ?? 0) > 0 && <em className={styles.phDay} dir="ltr">{fmt(today[p.id])}</em>}</button>
                  ))}
                </div>
              </div>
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
                  {track && <button type="button" className={styles.kpiDay} onClick={() => setStatsOpen(true)} title={t("focus.stats")}><b dir="ltr">{fmt(todayAll)}</b>{t("focus.today")}</button>}
                  {total !== undefined && <span className={styles.kpiTot}><b>{total.toLocaleString()}</b>{t("adhkar.misbaha.total")}</span>}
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
            {statsOpen && track && <StatsPanel key="stats" selected={phraseId} onClose={() => setStatsOpen(false)} />}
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

/* ============ Suivi: nefs s-stats dyal 2D, dakhel l-khalwa ============ */
const useEscape = (onClose: () => void) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
};
const StatsPanel = ({ selected, onClose }: { selected?: string; onClose: () => void }) => {
  const { t } = useI18n();
  useEscape(onClose);
  return (
    <>
      <motion.div className={styles.pickScrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden />
      <motion.div className={`${styles.picker} ${styles.statsPanel}`} role="dialog" aria-label={t("focus.stats")}
        initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
        <div className={styles.pickHead}>
          <strong>{t("focus.stats")}</strong>
          <button className={styles.pickClose} onClick={onClose} aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <TasbihStats selected={selected} />
      </motion.div>
    </>
  );
};
/** Rsem 7a9i9i dyal n-nou3 (m-rendri merra wa7da); fallback: CSS */
const KindThumb = ({ kind, color, delay }: { kind: BeadKind; color: string; delay: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const src = bakeThumb(kind, color), c = ref.current;
      if (!src || !c) return;
      const g = c.getContext("2d")!; g.clearRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0);
      setOk(true);
    }, delay);
    return () => window.clearTimeout(id);
  }, [kind, color, delay]);
  return (
    <span className={styles.thumb} data-ok={ok ? "" : undefined} aria-hidden>
      <canvas ref={ref} width={192} height={88} />
      {!ok && <span className={styles.kindArt} data-kind={kind} style={{ ["--c" as string]: color }}><i /><i /><i /></span>}
    </span>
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
  const { style, setKind, setColor, theme, setTheme, pose, setPose, surface, setSurface } = useMisbahaStyle();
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
          {BEAD_KINDS.map((k, i) => (
            <button key={k.id} role="radio" aria-checked={kind === k.id} className={`${styles.kind} ${kind === k.id ? styles.kindOn : ""}`} onClick={() => setKind(k.id)}>
              <KindThumb kind={k.id} color={colorOf(style, k.id)} delay={320 + i * 24} />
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
        <span className={styles.pickLabel}>{t("misbaha.pose")}</span>
        <Seg label={t("misbaha.pose")} value={pose} onPick={setPose} items={POSES.map((v) => ({ v, l: t(`misbaha.pose.${v}` as DictKey) }))} />
        <span className={styles.pickLabel}>{t("misbaha.surface")}</span>
        <Seg label={t("misbaha.surface")} value={surface} onPick={setSurface} items={SURFACES.map((v) => ({ v, l: t(`misbaha.surface.${v}` as DictKey) }))} />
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
