"use client";
// 7abbat dyal 2D = 7abbat dyal 3D m-rendriyin merra wa7da f atlas (32 zawya -> d-dow dima mn nefs l-jiha).
// Mn ba3d 2D ghir drawImage (bla WebGL). L-renderer kay-t-7eyyed ba3d 12 s bla khdma.
import * as THREE from "three";
import { applyStudioEnvironment } from "@/lib/three/nour3d";
import type { BeadKind } from "@/lib/misbahaStyle";
import { beadGeometry, beadLights, beadMaterial, imamGeometry, separatorGeometry, tone, type BeadMaterial } from "./misbaha3d";

export const ANGLES = 32;
const COLS = 8, ROWS = 4;
/** canvas = 8 x 4 khana; span = 3erd dyal l-khana b pitch */
export interface Atlas { canvas: HTMLCanvasElement; cell: number; span: number }
export interface BeadAtlas { bead: Atlas; done: Atlas; now: Atlas; sep: Atlas; imam: Atlas }

let ctx: { r: THREE.WebGLRenderer; scene: THREE.Scene; env: THREE.Texture } | null = null;
let dead = false, timer = 0;
const getCtx = () => {
  if (ctx || dead) return ctx;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
    const scene = new THREE.Scene(), l = beadLights();
    scene.add(l.amb, l.key, l.rim);
    ctx = { r, scene, env: applyStudioEnvironment(r, scene) };
  } catch { dead = true; }
  return ctx;
};
const later = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { if (!ctx) return; ctx.env.dispose(); ctx.r.dispose(); ctx.r.forceContextLoss(); ctx = null; }, 12000);
};

const shoot = (geo: THREE.BufferGeometry, mat: BeadMaterial, color: THREE.Color, cols: number, rows: number, cell: number, span: number, angle: (i: number) => number, spin = 0): HTMLCanvasElement => {
  const { r, scene } = ctx!, w = cols * cell, h = rows * cell, n = cols * rows;
  const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D();
  m.frustumCulled = false;
  for (let i = 0; i < n; i++) {
    o.position.set(((i % cols) + 0.5) * span, -(((i / cols) | 0) + 0.5) * span, 0); o.rotation.set(0, 0, angle(i)); if (spin) o.rotateY(spin + i);
    o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, color);
  }
  const cam = new THREE.OrthographicCamera(0, cols * span, 0, -rows * span, -20, 20);
  scene.add(m); r.setSize(w, h, false); r.render(scene, cam); scene.remove(m); m.dispose();
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(r.domElement, 0, 0);
  return c;
};

const cache = new Map<string, BeadAtlas>();
/** ppp = pixels l kol pitch (m3a DPR) */
export const bakeBeads = (kind: BeadKind, hex: string, ppp: number): BeadAtlas | null => {
  const k = `${kind}|${hex}|${ppp}`, hit = cache.get(k);
  if (hit) return hit;
  if (!getCtx()) return null;
  try {
    const mat = beadMaterial(kind, ctx!.env), base = new THREE.Color(hex), c = new THREE.Color();
    const g = beadGeometry(kind, false), sg = separatorGeometry(false), ig = imamGeometry(false);
    const ang = (i: number) => (i / ANGLES) * Math.PI * 2;
    const mk = (geo: THREE.BufferGeometry, col: THREE.Color, span: number): Atlas => {
      const cell = Math.round(ppp * span);
      return { canvas: shoot(geo, mat, col, COLS, ROWS, cell, span, ang), cell, span };
    };
    const out: BeadAtlas = {
      bead: mk(g, tone(base, 5, "next", c), 1.5), done: mk(g, tone(base, 5, "done", c), 1.5), now: mk(g, tone(base, 5, "now", c), 1.5),
      sep: mk(sg, c.copy(base), 1.5), imam: mk(ig, c.copy(base), 5.6),
    };
    g.dispose(); sg.dispose(); ig.dispose(); mat.map?.dispose(); mat.dispose();
    if (cache.size > 5) cache.delete(cache.keys().next().value!);
    cache.set(k, out);
    return out;
  } catch { return null; } finally { later(); }
};

const thumbs = new Map<string, HTMLCanvasElement>();
/** 3 7abbat f saff (ikhtiyar dyal n-nou3) */
export const bakeThumb = (kind: BeadKind, hex: string): HTMLCanvasElement | null => {
  const k = `${kind}|${hex}`, hit = thumbs.get(k);
  if (hit) return hit;
  if (!getCtx()) return null;
  try {
    const mat = beadMaterial(kind, ctx!.env), g = beadGeometry(kind, false);
    const one = shoot(g, mat, new THREE.Color(hex).multiplyScalar(1.05), 1, 1, 96, 1.5, () => -Math.PI / 2);
    g.dispose(); mat.map?.dispose(); mat.dispose();
    const c = document.createElement("canvas"); c.width = 192; c.height = 88;
    const q = c.getContext("2d")!;
    q.fillStyle = "#caa24a"; q.fillRect(0, 42.5, 192, 3);
    for (const x of [-16, 48, 112]) q.drawImage(one, x, -4);
    if (thumbs.size > 80) thumbs.clear();
    thumbs.set(k, c);
    return c;
  } catch { return null; } finally { later(); }
};
