"use client";

import { useEffect } from "react";
import { setNourMood } from "@/lib/three/nourMood";

/** Kol page kat-goul l l-background chno bghat (calm / star / still) — bla render */
export const NourMood = ({ calm = false, star = true, still = false }: { calm?: boolean; star?: boolean; still?: boolean }) => {
  useEffect(() => { setNourMood({ calm, star, still }); }, [calm, star, still]);
  return null;
};
