"use client";

// Style dyal l-misbaha (3D Sanctuaire + cadran 2D): 4 anwa3 dyal t-tasabi7, w kol nou3 b l-lon dyalo.
// Kay-t-sejjel f l-portable (localStorage) — kol nou3 kay-tfekker l-lon li khtariti lih.
import { useCallback } from "react";
import { useLocalState } from "./localStore";

export type BeadKind = "gem" | "amber" | "wood" | "crystal";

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
];

export interface MisbahaStyle {
  kind: BeadKind;
  /** L-lon li t-khtar l kol nou3 (preset wla custom #rrggbb) */
  colors: Partial<Record<BeadKind, string>>;
}

const DEFAULT: MisbahaStyle = { kind: "gem", colors: {} };
const HEX = /^#[0-9a-f]{6}$/i;

export const kindDef = (k: BeadKind) => BEAD_KINDS.find((x) => x.id === k) ?? BEAD_KINDS[0];
export const colorOf = (s: MisbahaStyle, k: BeadKind = s.kind) => {
  const c = s.colors[k];
  return c && HEX.test(c) ? c : kindDef(k).swatches[0].color;
};

export const useMisbahaStyle = () => {
  const [raw, setRaw] = useLocalState<MisbahaStyle>("ltd.misbaha.style", DEFAULT);
  const style: MisbahaStyle = BEAD_KINDS.some((k) => k.id === raw?.kind) ? raw : DEFAULT;
  const setKind = useCallback((kind: BeadKind) => setRaw((p) => ({ ...(p ?? DEFAULT), kind })), [setRaw]);
  const setColor = useCallback((kind: BeadKind, color: string) => {
    if (!HEX.test(color)) return;
    setRaw((p) => ({ ...(p ?? DEFAULT), kind, colors: { ...(p?.colors ?? {}), [kind]: color.toLowerCase() } }));
  }, [setRaw]);
  return { style, color: colorOf(style), setKind, setColor };
};
