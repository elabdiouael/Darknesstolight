"use client";

// Style dyal l-misbaha (3D Sanctuaire + cadran 2D): 21 nou3 dyal t-tasabi7, w kol nou3 b l-lon dyalo, + 8 ambiances.
// Kay-t-sejjel f l-portable (localStorage) — kol nou3 kay-tfekker l-lon li khtariti lih.
import type React from "react";
import { useCallback } from "react";
import { useLocalState } from "./localStore";
import { POSES, type StrandPose } from "./misbaha/strand";
import { SURFACES, type SurfaceId } from "./misbaha/surfaces";

export type BeadKind = "gem" | "amber" | "wood" | "crystal" | "pearl" | "coral" | "silver" | "star" | "cube" | "glow" | "hilal" | "kawkab" | "almas"
  | "aqeeq" | "melon" | "zellige" | "qubba" | "fanous" | "ward" | "qatra" | "filigree";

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
  {
    id: "hilal", // Hilal: 9mar sghir m-ftou7 l-berra
    swatches: [
      { color: "#e6c25a", name: { fr: "Or", en: "Gold", ar: "ذهبي" } },
      { color: "#dfe6f2", name: { fr: "Clair de lune", en: "Moonlight", ar: "فضة القمر" } },
      { color: "#2fb886", name: { fr: "Émeraude", en: "Emerald", ar: "زمردي" } },
      { color: "#4f7bff", name: { fr: "Lapis", en: "Lapis", ar: "لازوردي" } },
      { color: "#e0567a", name: { fr: "Rubis", en: "Ruby", ar: "ياقوتي" } },
    ],
  },
  {
    id: "kawkab", // Kawkab b 7al9a (Zu7al)
    swatches: [
      { color: "#d9a35a", name: { fr: "Saturne", en: "Saturn", ar: "زحل" } },
      { color: "#4aa8ff", name: { fr: "Neptune", en: "Neptune", ar: "نبتون" } },
      { color: "#c8553d", name: { fr: "Mars", en: "Mars", ar: "المريخ" } },
      { color: "#8fd9c0", name: { fr: "Uranus", en: "Uranus", ar: "أورانوس" } },
      { color: "#b48cff", name: { fr: "Nébuleuse", en: "Nebula", ar: "سديم" } },
    ],
  },
  {
    id: "almas", // Almas: taille brillant (facettes)
    swatches: [
      { color: "#e8f4ff", name: { fr: "Diamant", en: "Diamond", ar: "ألماس" } },
      { color: "#7fd0ff", name: { fr: "Topaze bleue", en: "Blue topaz", ar: "توباز" } },
      { color: "#ff7aa8", name: { fr: "Diamant rose", en: "Pink diamond", ar: "ألماس وردي" } },
      { color: "#ffd166", name: { fr: "Citrine", en: "Citrine", ar: "سيترين" } },
      { color: "#3ad18f", name: { fr: "Émeraude", en: "Emerald", ar: "زمرد" } },
      { color: "#9b6bff", name: { fr: "Améthyste", en: "Amethyst", ar: "جمشت" } },
    ],
  },
  {
    id: "aqeeq", // 3a9i9: barmil m-sqol b tabaqat
    swatches: [
      { color: "#a8341a", name: { fr: "Cornaline", en: "Carnelian", ar: "عقيق أحمر" } },
      { color: "#5a3a86", name: { fr: "Violette", en: "Violet", ar: "بنفسجي" } },
      { color: "#2f6f5e", name: { fr: "Mousse", en: "Moss", ar: "أخضر" } },
      { color: "#c98a3c", name: { fr: "Miel", en: "Honey", ar: "عسلي" } },
      { color: "#3a4250", name: { fr: "Grise", en: "Grey", ar: "رمادي" } },
    ],
  },
  {
    id: "melon", // 7abba m-fel9a b dlou3
    swatches: [
      { color: "#1f7fa8", name: { fr: "Turquoise", en: "Turquoise", ar: "فيروزي" } },
      { color: "#1a7a4a", name: { fr: "Jade", en: "Jade", ar: "يشم" } },
      { color: "#b0283c", name: { fr: "Grenade", en: "Pomegranate", ar: "رماني" } },
      { color: "#d9a441", name: { fr: "Safran", en: "Saffron", ar: "زعفراني" } },
      { color: "#ece4d4", name: { fr: "Ivoire", en: "Ivory", ar: "عاجي" } },
    ],
  },
  {
    id: "zellige", // Mwechour m-tmen b njoum dhab
    swatches: [
      { color: "#1450a0", name: { fr: "Bleu Fès", en: "Fez blue", ar: "أزرق فاسي" } },
      { color: "#0c7a55", name: { fr: "Vert Meknès", en: "Meknes green", ar: "أخضر مكناسي" } },
      { color: "#e8dfca", name: { fr: "Blanc", en: "White", ar: "أبيض" } },
      { color: "#7a1f2a", name: { fr: "Bordeaux", en: "Burgundy", ar: "خمري" } },
      { color: "#1b1d24", name: { fr: "Noir", en: "Black", ar: "أسود" } },
    ],
  },
  {
    id: "qubba", // Qobba dyal l-masjid
    swatches: [
      { color: "#168a5c", name: { fr: "Dôme vert", en: "Green dome", ar: "القبة الخضراء" } },
      { color: "#1f8fb0", name: { fr: "Turquoise", en: "Turquoise", ar: "فيروزية" } },
      { color: "#c9962e", name: { fr: "Dorée", en: "Golden", ar: "ذهبية" } },
      { color: "#e6e2da", name: { fr: "Marbre", en: "Marble", ar: "رخامية" } },
      { color: "#24408e", name: { fr: "Nuit", en: "Night", ar: "ليلية" } },
    ],
  },
  {
    id: "fanous", // Fanous kay-dwi
    swatches: [
      { color: "#ff9a2e", name: { fr: "Flamme", en: "Flame", ar: "لهب" } },
      { color: "#ff4a4a", name: { fr: "Rubis", en: "Ruby", ar: "ياقوتي" } },
      { color: "#36d69a", name: { fr: "Menthe", en: "Mint", ar: "نعناعي" } },
      { color: "#4aa8ff", name: { fr: "Azur", en: "Azure", ar: "سماوي" } },
      { color: "#c07aff", name: { fr: "Lilas", en: "Lilac", ar: "ليلكي" } },
    ],
  },
  {
    id: "ward", // Warda b wra9
    swatches: [
      { color: "#e0476f", name: { fr: "Damas", en: "Damask", ar: "دمشقي" } },
      { color: "#f3e6e0", name: { fr: "Jasmin", en: "Jasmine", ar: "ياسمين" } },
      { color: "#f0a86a", name: { fr: "Pêche", en: "Peach", ar: "خوخي" } },
      { color: "#8f1d3a", name: { fr: "Velours", en: "Velvet", ar: "مخملي" } },
      { color: "#8a6fd0", name: { fr: "Lavande", en: "Lavender", ar: "خزامى" } },
    ],
  },
  {
    id: "qatra", // Qatra dyal l-ma
    swatches: [
      { color: "#5cc0f0", name: { fr: "Zamzam", en: "Zamzam", ar: "زمزم" } },
      { color: "#4fe0c0", name: { fr: "Lagon", en: "Lagoon", ar: "بحيرة" } },
      { color: "#f2b8d0", name: { fr: "Rosée", en: "Dew", ar: "ندى" } },
      { color: "#e8eef8", name: { fr: "Pluie", en: "Rain", ar: "مطر" } },
      { color: "#f2a53a", name: { fr: "Miel", en: "Honey", ar: "عسل" } },
    ],
  },
  {
    id: "filigree", // Sel9 dhab 7awl jawhara
    swatches: [
      { color: "#0f7a56", name: { fr: "Émeraude", en: "Emerald", ar: "زمرد" } },
      { color: "#a3152f", name: { fr: "Rubis", en: "Ruby", ar: "ياقوت" } },
      { color: "#1c46a6", name: { fr: "Saphir", en: "Sapphire", ar: "ياقوت أزرق" } },
      { color: "#17181d", name: { fr: "Onyx", en: "Onyx", ar: "جزع" } },
      { color: "#6b2fa0", name: { fr: "Améthyste", en: "Amethyst", ar: "جمشت" } },
    ],
  },
];

/* ---------- Ambiances (themes) dyal t-tasbi7: l-jaw dyal l-Sanctuaire 3D w l-cadran 2D ----------
   Kol theme = l-background, l-hala, w l-alwan dyal d-dow (3D). L-7abbat (nou3 + lon) kay-b9aw kima homa. */
export type TasbihThemeId = "nour" | "haram" | "rawda" | "fajr" | "sahara" | "bahr" | "qamar" | "yaqut"
  | "aurora" | "majorelle" | "andalus" | "majarra" | "qadr" | "zumurrud" | "jamr" | "thalj" | "ward" | "dhahab";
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
  /** Zakhrafa tabta (CSS: gradients / SVG) fo9 l-background — 0 coût f kol frame */
  pattern?: string;
}

/* Zakhrafat dyal les ambiances jdad (SVG / gradients tabtin) */
const svg = (body: string, size: number) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'%3E${body}%3C/svg%3E")`;
const dots = (c: string, list: [number, number, number][]) => list.map(([x, y, r]) => `radial-gradient(${r}px ${r}px at ${x}% ${y}%, ${c}, transparent)`).join(", ");
const STARS: [number, number, number][] = [[8, 12, 1.2], [22, 30, 1], [35, 8, 1.4], [48, 22, 1], [63, 14, 1.3], [78, 6, 1], [90, 26, 1.2], [14, 48, 1], [70, 40, 1.1], [86, 58, 1], [30, 62, 1.2], [55, 72, 1], [12, 84, 1.3], [44, 90, 1], [92, 88, 1.2], [66, 94, 1]];
const P_ZELLIGE = (c: string, o: number) => svg(`%3Cg fill='none' stroke='%23${c}' stroke-opacity='${o}'%3E%3Cpath d='M30 4l7.6 18.4L56 30l-18.4 7.6L30 56l-7.6-18.4L4 30l18.4-7.6z'/%3E%3Crect x='19' y='19' width='22' height='22'/%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E`, 60);
const P_KHATAM = (c: string, o: number) => svg(`%3Cg fill='none' stroke='%23${c}' stroke-opacity='${o}'%3E%3Crect x='14' y='14' width='20' height='20'/%3E%3Crect x='14' y='14' width='20' height='20' transform='rotate(45 24 24)'/%3E%3Cpath d='M0 0l14 14M48 0L34 14M0 48l14-14M48 48L34 34'/%3E%3C/g%3E`, 48);
const P_ARABESQUE = svg(`%3Cg fill='none' stroke-opacity='.1'%3E%3Ccircle cx='0' cy='0' r='22' stroke='%2358d6c8'/%3E%3Ccircle cx='44' cy='0' r='22' stroke='%2358d6c8'/%3E%3Ccircle cx='0' cy='44' r='22' stroke='%2358d6c8'/%3E%3Ccircle cx='44' cy='44' r='22' stroke='%2358d6c8'/%3E%3Ccircle cx='22' cy='22' r='22' stroke='%23e8925a'/%3E%3C/g%3E`, 44);
const P_ROSE = svg(`%3Cg fill='%23ff9ac0' fill-opacity='.06'%3E%3Cellipse cx='32' cy='20' rx='5' ry='11'/%3E%3Cellipse cx='32' cy='44' rx='5' ry='11'/%3E%3Cellipse cx='20' cy='32' rx='11' ry='5'/%3E%3Cellipse cx='44' cy='32' rx='11' ry='5'/%3E%3C/g%3E%3Ccircle cx='32' cy='32' r='3' fill='%23f0c890' fill-opacity='.1'/%3E`, 64);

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
  // ---- Ambiances jdad (zakhrafa tabta) ----
  { id: "aurora", name: { fr: "Aurore boréale", en: "Northern lights", ar: "الشفق" }, bg: ["#03141a", "#010608"],
    glowA: "rgba(60, 255, 180, 0.22)", glowB: "rgba(140, 90, 255, 0.24)", dial: ["rgba(110, 255, 200, 0.3)", "rgba(6, 40, 44, 0.82)"], accent: "#7dffd0",
    amb: 0x1f5a5a, key: 0xe8fff4, rim: 0x8a6cff, halo: 0x5effc0, ringA: 0x7dffd0, ringB: 0xa58cff, gate: 0xd8fff0,
    pattern: "linear-gradient(112deg, transparent 26%, rgba(90, 255, 190, 0.12) 38%, transparent 48%), linear-gradient(98deg, transparent 46%, rgba(150, 110, 255, 0.13) 58%, transparent 68%), repeating-linear-gradient(90deg, rgba(160, 255, 220, 0.035) 0 2px, transparent 2px 9px)" },
  { id: "majorelle", name: { fr: "Majorelle", en: "Majorelle", ar: "ماجوريل" }, bg: ["#0b1d78", "#030a2e"],
    glowA: "rgba(255, 210, 60, 0.2)", glowB: "rgba(40, 90, 255, 0.32)", dial: ["rgba(255, 215, 90, 0.3)", "rgba(10, 24, 90, 0.82)"], accent: "#ffd23f",
    amb: 0x1a2a8a, key: 0xfff0c0, rim: 0x3f6bff, halo: 0xffd23f, ringA: 0xffd23f, ringB: 0x5a8bff, gate: 0xfff0b0,
    pattern: P_ZELLIGE("ffd23f", 0.11) },
  { id: "andalus", name: { fr: "Alhambra", en: "Alhambra", ar: "الحمراء" }, bg: ["#1c0d08", "#080403"],
    glowA: "rgba(40, 190, 180, 0.2)", glowB: "rgba(210, 110, 60, 0.26)", dial: ["rgba(60, 200, 190, 0.3)", "rgba(50, 20, 10, 0.82)"], accent: "#58d6c8",
    amb: 0x4a2a1a, key: 0xffe0c0, rim: 0x2fc8b8, halo: 0xe08a50, ringA: 0xe8b070, ringB: 0x58d6c8, gate: 0xffe2c0,
    pattern: P_ARABESQUE },
  { id: "majarra", name: { fr: "Galaxie", en: "Galaxy", ar: "المجرة" }, bg: ["#0d0520", "#020108"],
    glowA: "rgba(170, 100, 255, 0.28)", glowB: "rgba(255, 90, 200, 0.18)", dial: ["rgba(200, 150, 255, 0.3)", "rgba(30, 10, 60, 0.84)"], accent: "#d4b4ff",
    amb: 0x3a1f6a, key: 0xf4e8ff, rim: 0xb47cff, halo: 0xff8ad8, ringA: 0xe0c8ff, ringB: 0xff9ae0, gate: 0xf8e8ff,
    pattern: `${dots("rgba(255, 255, 255, 0.85)", STARS)}, linear-gradient(135deg, transparent 32%, rgba(200, 150, 255, 0.13) 48%, rgba(255, 140, 210, 0.08) 54%, transparent 68%)` },
  { id: "qadr", name: { fr: "Nuit du Destin", en: "Night of Decree", ar: "ليلة القدر" }, bg: ["#05081c", "#010208"],
    glowA: "rgba(255, 215, 130, 0.22)", glowB: "rgba(70, 90, 200, 0.24)", dial: ["rgba(255, 220, 150, 0.3)", "rgba(10, 14, 40, 0.84)"], accent: "#ffe3a0",
    amb: 0x1f2a55, key: 0xfff0d0, rim: 0xffd27a, halo: 0xffe3a0, ringA: 0xffe3a0, ringB: 0x9fb4ff, gate: 0xfff4d8,
    pattern: `${dots("rgba(255, 228, 160, 0.9)", STARS.slice(0, 11))}, linear-gradient(90deg, transparent 42%, rgba(255, 225, 160, 0.1) 50%, transparent 58%)` },
  { id: "zumurrud", name: { fr: "Émeraude royale", en: "Royal emerald", ar: "الزمرد" }, bg: ["#022016", "#010a06"],
    glowA: "rgba(212, 175, 55, 0.22)", glowB: "rgba(20, 200, 120, 0.26)", dial: ["rgba(60, 230, 150, 0.32)", "rgba(4, 46, 28, 0.84)"], accent: "#ecd08a",
    amb: 0x0f5a3a, key: 0xfff2c8, rim: 0x2fe39a, halo: 0xd4af37, ringA: 0xecd08a, ringB: 0x2fe39a, gate: 0xfff0b8,
    pattern: P_KHATAM("ecd08a", 0.1) },
  { id: "jamr", name: { fr: "Braise", en: "Embers", ar: "الجمر" }, bg: ["#140604", "#050101"],
    glowA: "rgba(255, 110, 40, 0.26)", glowB: "rgba(255, 50, 30, 0.2)", dial: ["rgba(255, 140, 60, 0.32)", "rgba(50, 10, 4, 0.84)"], accent: "#ffa060",
    amb: 0x4a1a0a, key: 0xffc890, rim: 0xff5a2a, halo: 0xff7a3a, ringA: 0xffb070, ringB: 0xff6a3a, gate: 0xffd0a0,
    pattern: `radial-gradient(90% 42% at 50% 112%, rgba(255, 90, 30, 0.34), transparent 70%), ${dots("rgba(255, 150, 70, 0.9)", STARS.filter((_, i) => i % 2 === 0).map(([x, y, r]) => [x, 50 + y / 2, r]))}` },
  { id: "thalj", name: { fr: "Glacier", en: "Glacier", ar: "الثلج" }, bg: ["#0a1a26", "#03080d"],
    glowA: "rgba(200, 240, 255, 0.24)", glowB: "rgba(90, 200, 255, 0.2)", dial: ["rgba(200, 240, 255, 0.3)", "rgba(10, 34, 50, 0.84)"], accent: "#d8f4ff",
    amb: 0x2a4a5a, key: 0xffffff, rim: 0x9fe4ff, halo: 0xd8f4ff, ringA: 0xe8f8ff, ringB: 0x8fd8ff, gate: 0xffffff,
    pattern: `repeating-linear-gradient(60deg, rgba(220, 245, 255, 0.045) 0 1px, transparent 1px 38px), repeating-linear-gradient(-60deg, rgba(220, 245, 255, 0.045) 0 1px, transparent 1px 38px), ${dots("rgba(240, 250, 255, 0.8)", STARS.slice(4))}` },
  { id: "ward", name: { fr: "Rose de Damas", en: "Damask rose", ar: "الورد" }, bg: ["#1f0612", "#0a0206"],
    glowA: "rgba(255, 120, 170, 0.24)", glowB: "rgba(212, 175, 55, 0.16)", dial: ["rgba(255, 150, 190, 0.3)", "rgba(60, 10, 30, 0.84)"], accent: "#ffb0cc",
    amb: 0x5a1f3a, key: 0xffe0e8, rim: 0xff7aa8, halo: 0xff9ac0, ringA: 0xf0c890, ringB: 0xff9ac0, gate: 0xffe4ec,
    pattern: P_ROSE },
  { id: "dhahab", name: { fr: "Or pur", en: "Pure gold", ar: "الذهب" }, bg: ["#0c0904", "#030201"],
    glowA: "rgba(255, 200, 90, 0.26)", glowB: "rgba(160, 110, 30, 0.22)", dial: ["rgba(255, 215, 120, 0.34)", "rgba(36, 26, 6, 0.86)"], accent: "#ffd97a",
    amb: 0x4a3a18, key: 0xfff0c8, rim: 0xffc04a, halo: 0xffd97a, ringA: 0xffd97a, ringB: 0xffb84a, gate: 0xfff0c0,
    pattern: "repeating-conic-gradient(from 0deg at 50% 46%, rgba(255, 210, 120, 0.055) 0deg 5deg, transparent 5deg 12deg), radial-gradient(40% 30% at 50% 46%, rgba(255, 220, 140, 0.14), transparent 70%)" },
];
export const themeDef = (id?: string) => TASBIH_THEMES.find((x) => x.id === id) ?? TASBIH_THEMES[0];
/** CSS vars dyal l-theme (2D + overlay 3D) */
export const themeVars = (d: TasbihThemeDef) => ({
  "--tz-bg1": d.bg[0], "--tz-bg2": d.bg[1], "--tz-glow-a": d.glowA, "--tz-glow-b": d.glowB,
  "--tz-dial-a": d.dial[0], "--tz-dial-b": d.dial[1], "--tz-accent": d.accent, "--tz-pattern": d.pattern ?? "none",
}) as React.CSSProperties;

export interface MisbahaStyle {
  kind: BeadKind;
  /** L-lon li t-khtar l kol nou3 (preset wla custom #rrggbb) */
  colors: Partial<Record<BeadKind, string>>;
  /** Ambiance (theme) — ila ma kaynach: "nour" (l-asli) */
  theme?: TasbihThemeId;
  /** Kifach m7tout: laid (3la l-ard) · hang (m3ell9) · ring · lotus */
  pose?: StrandPose;
  /** Fin m7tout: sejjada, rkham, khchab, rmel, fada2 */
  surface?: SurfaceId;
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
  const setPose = useCallback((pose: StrandPose) => setRaw((p) => ({ ...(p ?? DEFAULT), pose })), [setRaw]);
  const setSurface = useCallback((surface: SurfaceId) => setRaw((p) => ({ ...(p ?? DEFAULT), surface })), [setRaw]);
  const pose: StrandPose = POSES.includes(style.pose as StrandPose) ? style.pose! : "laid";
  const surface: SurfaceId = SURFACES.includes(style.surface as SurfaceId) ? style.surface! : "sajjada";
  return { style, pose, surface, setPose, setSurface, color: colorOf(style), theme: themeDef(style.theme), setKind, setColor, setTheme };
};
