"use client";

// "Dounya d s-salat" (lib/three/salat/dounya.ts): som3a b 5 tab9at wast l-mdina l-9dima, w ch-chems li kat-dour.
import type { SalatWorld } from "@/lib/three/salat/dounya";
import { createWorld3D } from "./World3D";

const EMPTY: SalatWorld = { state: [3, 3, 3, 3, 3], words: { names: ["", "", "", "", ""], times: ["", "", "", "", ""] }, rtl: false, sun: 0, night: false, angle: 0, alt: 0.6, phase: 0.3, aim: -1, go: 0, ring: false, held: false };
export const { Provider: DounyaProvider, Window: DounyaWindow, useWorld: useDounya, useEar: useDounyaEvent } = createWorld3D<SalatWorld>(EMPTY, () => import("@/lib/three/salat/dounya").then((m) => m.SALAT), "ltd.gov.dounya4k");
