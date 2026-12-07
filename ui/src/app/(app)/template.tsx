"use client";

// Template kay-remonter m3a kol navigation (dakhel l-AppShell li kay-b9a 7ay) -> "warp" dyal l-background 3D
// (njoum, zoom) + khett dyal dow kay-douz (PC ghir).
// 9bel kan voile k7el (opacity 0.55 -> 0) fo9 l-écran kaml f kol navigation: f tilifoun kan kayban b7al
// "glitch" (kolchi kay-ghber w y-rje3 f ~0.2s) w kan kay-kallef l-GPU (calque plein écran fo9 l-WebGL).
import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { triggerWarp } from "@/lib/three/nourMood";

const ease = [0.22, 1, 0.36, 1] as const;

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => { triggerWarp(1); }, []);
  return (
    <>
      {/* Scan: khett dyal dow kay-hbet mn l-fo9 l l-ta7t (mkhbi f tilifoun: globals.css .page-scan) */}
      <motion.span
        aria-hidden
        data-scan=""
        className="page-scan"
        initial={{ y: "-10vh", opacity: 1 }}
        animate={{ y: "110vh", opacity: 0 }}
        transition={{ duration: 0.75, ease }}
        style={{
          position: "fixed", left: 0, right: 0, top: 0, height: 2, zIndex: 901, pointerEvents: "none",
          background: "linear-gradient(90deg, transparent, #6fe8ff 20%, #fff4d6 50%, #6fe8ff 80%, transparent)",
          boxShadow: "0 0 26px 5px rgba(111,232,255,0.5)",
        }}
      />
      {children}
    </>
  );
}
