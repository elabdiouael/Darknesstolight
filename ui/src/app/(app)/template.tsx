"use client";

// Template kay-remonter m3a kol navigation (dakhel l-AppShell li kay-b9a 7ay).
// <ViewTransition>: l-page l-9dima kat-khrej w l-jdida kat-dkhol f nefs l-we9t (jihat: lib/motion/nav.ts, 7araka: app/motion.css).
// L-page l-9dima kat-b9a kat-ban 7ta t-koun l-jdida wajda -> ma kayn 7ta lhda khawya bin jouj pages.
import React, { useEffect, ViewTransition } from "react";
import { triggerWarp } from "@/lib/three/nourMood";

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => { triggerWarp(1); }, []);
  return <ViewTransition enter="pg-in" exit="pg-out" default="none">{children}</ViewTransition>;
}
