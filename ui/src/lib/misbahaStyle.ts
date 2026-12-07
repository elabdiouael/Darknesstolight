"use client";

// Style dyal l-misbaha (3D Sanctuaire + cadran 2D): 10 anwa3 dyal t-tasabi7, w kol nou3 b l-lon dyalo, + 8 ambiances.
// Kay-t-sejjel f l-portable (localStorage) — kol nou3 kay-tfekker l-lon li khtariti lih.
import type React from "react";
import { useCallback } from "react";
import { useLocalState } from "./localStore";

export type BeadKind = "gem" | "amber" | "wood" | "crystal" | "pearl" | "coral" | "silver" | "star" | "cube" | "glow";

export interface BeadSwatch {
  color: string;
  name: { fr: string; en: string; ar: string };
}

export interface BeadKindDef {
  id: BeadKind;
  swatches: BeadSwatch[];
}

export const BEAD_KINDS: BeadKindDef[] = [
  {
    id: "gem", // Jawhar: 7abbat mdawrin b ghoti9at dhab (l-chkel l-asli)
    swatches: [
      { color: "#0f6b4c", name: { fr: "Émeraude", en: "Emerald", ar: "زمرد" } },
      { color: "#1d4fa8", name: { fr: "Saphir", en: "Sapphire", ar: "ياقوت أزرق" } },
      { color: "#9b1730", name: { fr: "Rubis", en: "Ruby", ar: "ياقوت أحمر" } },
      { color: "#5b2a86", name: { fr: "Améthyste", en: "Amethyst", ar: "جمشت" } },
      { color: "#138a8a", name: { fr: "Turquoise", en: "Turquoise", ar: "فيروز" } },
      { color: "#1c1f26", name: { fr: "Onyx", en: "Onyx", ar: "جزع" } },
    ],
  },
  {
    id: "amber", // Kahraman: 7abbat twal (zitouni) kay-l9iw b3dhom
    swatches: [
      { color: "#c9781a", name: { fr: "Miel", en: "Honey", ar: "عسلي" } },
      { color: "#8a1f0e", name: { fr: "Cerise", en: "Cherry", ar: "كرزي" } },
      { color: "#e3bb52", name: { fr: "Citron", en: "Lemon", ar: "ليموني" } },
      { color: "#5c7a1c", name: { fr: "Olive", en: "Olive", ar: "زيتوني" } },
      { color: "#3a210c", name: { fr: "Cognac", en: "Cognac", ar: "داكن" } },
    ],
  },
  {
    id: "wood", // Khachab / 3oud: 7abbat barmil b 3erou9 l-khachab w 7l9at nou7as
    swatches: [
      { color: "#6a3d1c", name: { fr: "Oud", en: "Oud", ar: "عود" } },
      { color: "#221713", name: { fr: "Ébène", en: "Ebony", ar: "أبنوس" } },
      { color: "#b98450", name: { fr: "Santal", en: "Sandalwood", ar: "صندل" } },
      { color: "#8b6b3a", name: { fr: "Olivier", en: "Olive wood", ar: "خشب الزيتون" } },
      { color: "#6e2219", name: { fr: "Palissandre", en: "Rosewood", ar: "خشب الورد" } },
    ],
  },
  {
    id: "crystal", // Billawr: 7abbat m-9at3in (facettes) kay-l9tou d-dow
    swatches: [
      { color: "#dfe9ff", name: { fr: "Cristal", en: "Clear", ar: "شفاف" } },
      { color: "#6fe8d8", name: { fr: "Aqua", en: "Aqua", ar: "مائي" } },
      { color: "#f28fb5", name: { fr: "Rose", en: "Rose", ar: "وردي" } },
      { color: "#8a8fa0", name: { fr: "Fumé", en: "Smoky", ar: "دخاني" } },
      { color: "#e8c45a", name: { fr: "Doré", en: "Gold", ar: "ذهبي" } },
    ],
  },
  {
    id: "pearl", // Lou2lou2: koura n9iya b lam3a dyal n-nacre
    swatches: [
      { color: "#f3ecdf", name: { fr: "Nacre", en: "Nacre", ar: "صدفي" } },
      { color: "#f2cfd0", name: { fr: "Rosée", en: "Blush", ar: "وردي" } },
      { color: "#e9d3a1", name: { fr: "Dorée", en: "Golden", ar: "ذهبي" } },
      { color: "#3b3f4a", name: { fr: "Tahiti", en: "Tahitian", ar: "تاهيتي" } },
      { color: "#c7d8ee", name: { fr: "Bleutée", en: "Blue", ar: "أزرق" } },
    ],
  },
  {
    id: "coral", // Marjan: capsules mat
    swatches: [
      { color: "#c8402e", name: { fr: "Corail rouge", en: "Red coral", ar: "مرجان أحمر" } },
      { color: "#ec8a6b", name: { fr: "Saumon", en: "Salmon", ar: "سلموني" } },
      { color: "#e7a3a8", name: { fr: "Rose", en: "Pink", ar: "وردي" } },
      { color: "#2a1b1b", name: { fr: "Noir", en: "Black", ar: "أسود" } },
      { color: "#efe6dc", name: { fr: "Blanc", en: "White", ar: "أبيض" } },
    ],
  },
  {
    id: "silver", // Fodda m-n9ocha: koura metal b 7l9at
    swatches: [
      { color: "#c9ccd3", name: { fr: "Argent", en: "Silver", ar: "فضة" } },
      { color: "#e0bf62", name: { fr: "Or", en: "Gold", ar: "ذهب" } },
      { color: "#d9a08a", name: { fr: "Or rose", en: "Rose gold", ar: "ذهب وردي" } },
      { color: "#9a6a3a", name: { fr: "Bronze", en: "Bronze", ar: "برونز" } },
      { color: "#3a3d44", name: { fr: "Titane noir", en: "Black titanium", ar: "تيتان أسود" } },
      { color: "#4a6fa8", name: { fr: "Titane bleu", en: "Blue titanium", ar: "تيتان أزرق" } },
    ],
  },
  {
    id: "star", // Njoum: najma b 8 rous
    swatches: [
      { color: "#e5bf55", name: { fr: "Or", en: "Gold", ar: "ذهبي" } },
      { color: "#1a8a5e", name: { fr: "Émeraude", en: "Emerald", ar: "زمرد" } },
      { color: "#2c5fc4", name: { fr: "Saphir", en: "Sapphire", ar: "ياقوت أزرق" } },
      { color: "#b3243c", name: { fr: "Rubis", en: "Ruby", ar: "ياقوت أحمر" } },
      { color: "#cfd4dc", name: { fr: "Argent", en: "Silver", ar: "فضي" } },
    ],
  },
  {
    id: "cube", // Mka3bat laque (moderne)
    swatches: [
      { color: "#16181d", name: { fr: "Laque noire", en: "Black lacquer", ar: "أسود لامع" } },
      { color: "#4f9b7c", name: { fr: "Jade", en: "Jade", ar: "يشم" } },
      { color: "#ece3cf", name: { fr: "Ivoire", en: "Ivory", ar: "عاجي" } },
      { color: "#2aa3a3", name: { fr: "Turquoise", en: "Turquoise", ar: "فيروزي" } },
      { color: "#6e1b2a", name: { fr: "Bordeaux", en: "Burgundy", ar: "عنابي" } },
    ],
  },
  {
    id: "glow", // Fosfori: kay-dwi f d-dlam
    swatches: [
      { color: "#6dff9a", name: { fr: "Vert", en: "Green", ar: "أخضر" } },
      { color: "#5fe8ff", name: { fr: "Cyan", en: "Cyan", ar: "سماوي" } },
      { color: "#b48cff", name: { fr: "Violet", en: "Violet", ar: "بنفسجي" } },
      { color: "#ff7ac8", name: { fr: "Rose", en: "Pink", ar: "وردي" } },
      { color: "#ffb547", name: { fr: "Ambre", en: "Amber", ar: "كهرماني" } },
    ],
  },
];

/* ---------- Ambiances (themes) dyal t-tasbi7: l-jaw dyal l-Sanctuaire 3D w l-cadran 2D ----------
   Kol theme = l-background, l-hala, w l-alwan dyal d-dow (3D). L-7abbat (nou3 + lon) kay-b9aw kima homa. */
export type TasbihThemeId = "nour" | "haram" | "rawda" | "fajr" | "sahara" | "bahr" | "qamar" | "yaqut";
export interface TasbihThemeDef {
  id: TasbihThemeId;
  name: { fr: string; en: string; ar: string };
  /** Background (fo9 -> ta7t) + jouj hala (rgba) */
  bg: [string, string];
  glowA: string;
  glowB: string;
  /** Cadran 2D: l-7al9a (dow f l-west -> l-tarf) */
  dial: [string, string];
  /** Lon dyal n-nass (dikr) w l-accents */
  accent: string;
  /** 3D: ambient, key, rim, hala, 7al9at (A/B), l-bab */
  amb: number; key: number; rim: number; halo: number; ringA: number; ringB: number; gate: number;
}

export const TASBIH_THEMES: TasbihThemeDef[] = [
  { id: "nour", name: { fr: "Nour", en: "Nour", ar: "نور" }, bg: ["#02070d", "#010407"],
    glowA: "rgba(40, 110, 200, 0.22)", glowB: "rgba(23, 137, 90, 0.18)", dial: ["rgba(95, 211, 160, 0.28)", "rgba(7, 42, 29, 0.72)"], accent: "#5fd3a0",
    amb: 0x2a5f7a, key: 0xffe7b0, rim: 0x5cc8ff, halo: 0x6fb6ff, ringA: 0xecd08a, ringB: 0x6fe8d8, gate: 0xffe299 },
  { id: "haram", name: { fr: "Kaaba", en: "Kaaba", ar: "الكعبة" }, bg: ["#0b0906", "#030201"],
    glowA: "rgba(212, 175, 55, 0.22)", glowB: "rgba(130, 84, 18, 0.2)", dial: ["rgba(236, 208, 138, 0.3)", "rgba(40, 28, 6, 0.8)"], accent: "#ecd08a",
    amb: 0x4a3a20, key: 0xffe2a8, rim: 0xffb648, halo: 0xffc65a, ringA: 0xecd08a, ringB: 0xffd27a, gate: 0xffe299 },
  { id: "rawda", name: { fr: "Rawda", en: "Rawda", ar: "الروضة" }, bg: ["#03190f", "#010a06"],
    glowA: "rgba(40, 180, 110, 0.26)", glowB: "rgba(212, 175, 55, 0.15)", dial: ["rgba(110, 230, 160, 0.32)", "rgba(6, 48, 28, 0.8)"], accent: "#7cf0b4",
    amb: 0x1f6a46, key: 0xfff0c0, rim: 0x5fe3a0, halo: 0x5fe3a0, ringA: 0xecd08a, ringB: 0x7cf0b4, gate: 0xfff0b0 },
  { id: "fajr", name: { fr: "Aube", en: "Dawn", ar: "الفجر" }, bg: ["#1b1030", "#08050f"],
    glowA: "rgba(255, 140, 170, 0.24)", glowB: "rgba(120, 90, 255, 0.22)", dial: ["rgba(255, 170, 190, 0.3)", "rgba(46, 22, 70, 0.8)"], accent: "#ffb3c8",
    amb: 0x4a2f6a, key: 0xffc9a8, rim: 0xb48cff, halo: 0xff9ec0, ringA: 0xffd6a0, ringB: 0xc7a4ff, gate: 0xffd2b0 },
  { id: "sahara", name: { fr: "Désert", en: "Desert", ar: "الصحراء" }, bg: ["#1d0f05", "#080402"],
    glowA: "rgba(230, 130, 50, 0.24)", glowB: "rgba(170, 70, 24, 0.2)", dial: ["rgba(255, 170, 90, 0.3)", "rgba(60, 26, 8, 0.82)"], accent: "#f6b26b",
    amb: 0x5a3418, key: 0xffc27a, rim: 0xff8a4a, halo: 0xffa860, ringA: 0xf2c27a, ringB: 0xff9f5a, gate: 0xffd08a },
  { id: "bahr", name: { fr: "Océan", en: "Ocean", ar: "البحر" }, bg: ["#021627", "#010812"],
    glowA: "rgba(30, 150, 255, 0.28)", glowB: "rgba(0, 200, 200, 0.18)", dial: ["rgba(90, 190, 255, 0.32)", "rgba(4, 30, 60, 0.82)"], accent: "#7fd4ff",
    amb: 0x174a7a, key: 0xd8f0ff, rim: 0x3ac8ff, halo: 0x5ab8ff, ringA: 0xbfe6ff, ringB: 0x4fe3ff, gate: 0xd0f4ff },
  { id: "qamar", name: { fr: "Clair de lune", en: "Moonlight", ar: "القمر" }, bg: ["#0e121a", "#04060a"],
    glowA: "rgba(200, 215, 240, 0.2)", glowB: "rgba(120, 140, 180, 0.18)", dial: ["rgba(210, 225, 250, 0.26)", "rgba(28, 34, 48, 0.82)"], accent: "#d6e2ff",
    amb: 0x3a4458, key: 0xf0f4ff, rim: 0x9fb4d8, halo: 0xdce6ff, ringA: 0xe6ecf8, ringB: 0xaabfe6, gate: 0xffffff },
  { id: "yaqut", name: { fr: "Rubis", en: "Ruby", ar: "الياقوت" }, bg: ["#1b0409", "#080103"],
    glowA: "rgba(220, 40, 80, 0.24)", glowB: "rgba(212, 175, 55, 0.15)", dial: ["rgba(255, 90, 120, 0.3)", "rgba(60, 6, 18, 0.82)"], accent: "#ff8fa8",
    amb: 0x5a1a28, key: 0xffd8b8, rim: 0xff4a70, halo: 0xff6a8a, ringA: 0xecd08a, ringB: 0xff7a96, gate: 0xffd0b0 },
];
export const themeDef = (id?: string) => TASBIH_THEMES.find((x) => x.id === id) ?? TASBIH_THEMES[0];
/** CSS vars dyal l-theme (2D + overlay 3D) */
export const themeVars = (d: TasbihThemeDef) => ({
  "--tz-bg1": d.bg[0], "--tz-bg2": d.bg[1], "--tz-glow-a": d.glowA, "--tz-glow-b": d.glowB,
  "--tz-dial-a": d.dial[0], "--tz-dial-b": d.dial[1], "--tz-accent": d.accent,
}) as React.CSSProperties;

export interface MisbahaStyle {
  kind: BeadKind;
  /** L-lon li t-khtar l kol nou3 (preset wla custom #rrggbb) */
  colors: Partial<Record<BeadKind, string>>;
  /** Ambiance (theme) — ila ma kaynach: "nour" (l-asli) */
  theme?: TasbihThemeId;
}

const DEFAULT: MisbahaStyle = { kind: "gem", colors: {} };
const HEX = /^#[0-9a-f]{6}$/i;

export const kindDef = (k: BeadKind) => BEAD_KINDS.find((x) => x.id === k) ?? BEAD_KINDS[0];
export const colorOf = (s: MisbahaStyle, k: BeadKind = s.kind) => {
  const c = s.colors?.[k];
  return c && HEX.test(c) ? c : kindDef(k).swatches[0].color;
};

export const useMisbahaStyle = () => {
  const [raw, setRaw] = useLocalState<MisbahaStyle>("ltd.misbaha.style", DEFAULT);
  const style: MisbahaStyle = BEAD_KINDS.some((k) => k.id === raw?.kind) ? { ...raw, colors: raw.colors ?? {} } : DEFAULT;
  const setKind = useCallback((kind: BeadKind) => setRaw((p) => ({ ...(p ?? DEFAULT), kind })), [setRaw]);
  const setColor = useCallback((kind: BeadKind, color: string) => {
    if (!HEX.test(color)) return;
    setRaw((p) => ({ ...(p ?? DEFAULT), kind, colors: { ...(p?.colors ?? {}), [kind]: color.toLowerCase() } }));
  }, [setRaw]);
  const setTheme = useCallback((theme: TasbihThemeId) => setRaw((p) => ({ ...(p ?? DEFAULT), theme })), [setRaw]);
  return { style, color: colorOf(style), theme: themeDef(style.theme), setKind, setColor, setTheme };
};
