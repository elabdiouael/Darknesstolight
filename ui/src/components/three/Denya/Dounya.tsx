"use client";

// "Dounya d s-salat" (lib/three/salat/dounya.ts): triya b 5 9nadel (kol we7ed = sala) f 9a3a m-zouwwe9a, w d-dow kay-tbe3 l-we9t.
import type { SalatWorld } from "@/lib/three/salat/dounya";
import { createWorld3D } from "./World3D";

const EMPTY: SalatWorld = { state: [3, 3, 3, 3, 3], words: { names: ["", "", "", "", ""], times: ["", "", "", "", ""] }, rtl: false, front: 0, sun: 0, night: false, angle: 0, alt: 0.6, phase: 0.3, aim: -1, go: 0, ring: false, held: false };
export const { Provider: DounyaProvider, Window: DounyaWindow, useWorld: useDounya, useEar: useDounyaEvent } = createWorld3D<SalatWorld>(EMPTY, () => import("@/lib/three/salat/dounya").then((m) => m.SALAT), "ltd.gov.dounya4k");
