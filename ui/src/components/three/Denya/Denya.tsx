"use client";

// "D-denya" (lib/three/denya): 3alam d l-page d Nawafil: dar, 4 jozor w j-jbel d 30 yawm f nefs l-bouhayra.
import type { DenyaData } from "@/lib/three/denya/denya";
import { createWorld3D } from "./World3D";

const EMPTY: DenyaData = { place: "dar", dar: { bays: [0, 0, 0, 0, 0, 0], plants: [0, 0, 0, 0, 0, 0, 0, 0], count: 0, words: { bays: ["", "", "", "", "", ""], plants: ["", "", "", "", "", "", "", ""], times: ["", "", "", "", "", ""] }, knock: 0, rtl: false }, jbel: { win: [], extra: [], sel: 29, rtl: false }, aim: -1, go: 0, zoom: false, angle: 0.6, alt: 0.4, phase: 0.3, title: "" };
export const { Provider: DenyaProvider, Window: DenyaWindow, useWorld: useDenya, useEar: useDenyaEvent } = createWorld3D<DenyaData>(EMPTY, () => import("@/lib/three/denya/denya").then((m) => m.NAWAFIL), "ltd.gov.denya4k");
