"use client";

import { useEffect } from "react";
import { setNourMood } from "@/lib/three/nourMood";

/** Kol page kat-goul l l-background chno bghat (calm / still) — bla render */
export const NourMood = ({ calm = false, still = false }: { calm?: boolean; still?: boolean }) => {
  useEffect(() => { setNourMood({ calm, still }); }, [calm, still]);
  return null;
};
