"use client";

// "Launcher" — l-bab l-kolchi. Jouj wjouh, nefs l-7wayej (items.ts):
//   Tilifoun: "L-qobba" (LauncherPanel) kat-tla3 mn l-bouton d-dawra f west d-dock
//   PC      : palette dyal l-awamir (Ctrl / ⌘ + K)
// Kol wa7ed f chunk dyalo: kay-t-chargea mor ma t-bred l-page -> l-JS dyal l-bdya ma kay-t9elch.
import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { Me } from "@/services/api/khatmaService";
import { useMediaQuery } from "@/lib/useMediaQuery";

const loadPanel = () => import("./LauncherPanel");
const loadPalette = () => import("./LauncherPalette");
const Panel = dynamic(() => loadPanel().then((m) => m.LauncherPanel), { ssr: false });
const Palette = dynamic(() => loadPalette().then((m) => m.LauncherPalette), { ssr: false });

export interface LauncherProps { open: boolean; onClose: () => void; me: Me | null }

export const Launcher = (props: LauncherProps) => {
  const phone = useMediaQuery("(max-width: 760px), (pointer: coarse)");
  useEffect(() => {
    const id = window.setTimeout(() => { void (phone ? loadPanel() : loadPalette()); }, 1800);
    return () => clearTimeout(id);
  }, [phone]);
  return phone ? <Panel {...props} /> : <Palette {...props} />;
};
