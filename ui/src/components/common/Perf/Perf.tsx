"use client";

// PerfRoot: kay-7ett data-perf (niveau) w data-motion (7arakat d-dkhla) 3la <html>, kay-goul l framer-motion y-n9es
// l-7araka f "low", w kay-cha33el l-mil dyal t-tilifoun ila m-khtar. L-khtiyar dyal l-user: common/Quality.
import React, { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useFx } from "@/lib/fxPrefs";
import { syncTilt } from "@/lib/motion/tilt";
import { usePerf } from "@/lib/perf";

export const PerfRoot = ({ children }: { children: React.ReactNode }) => {
  const { tier } = usePerf();
  const { motion } = useFx();
  useEffect(() => { document.documentElement.dataset.perf = tier; }, [tier]);
  useEffect(() => { document.documentElement.toggleAttribute("data-calm-cards", !motion); }, [motion]);
  useEffect(() => syncTilt(), []);
  return <MotionConfig reducedMotion={tier === "low" ? "always" : "user"}>{children}</MotionConfig>;
};
