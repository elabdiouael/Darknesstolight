"use client";

import { useSyncExternalStore } from "react";
const q = () => window.matchMedia("(max-width: 1000px)");
const listen = (f: () => void) => { const m = q(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
/** Tilifoun / tablette: l-3D fo9 w l-ktaba t7t. PC: 7da be3diyat-hom. */
export const usePhone = () => useSyncExternalStore(listen, () => q().matches, () => false);
