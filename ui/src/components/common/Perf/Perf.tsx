"use client";

// PerfRoot: kay-7ett data-perf (niveau) w data-motion (7arakat d-dkhla) 3la <html>, kay-goul l framer-motion y-n9es
// l-7araka f "low", w kay-cha33el l-mil dyal t-tilifoun ila m-khtar. L-khtiyar dyal l-user: common/Quality.
import React, { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useFx } from "@/lib/fxPrefs";
import { watchRolling } from "@/lib/motion/nap";
import { syncTilt } from "@/lib/motion/tilt";
import { useStill } from "@/lib/motionPref";
import { usePerf } from "@/lib/perf";

export const PerfRoot = ({ children }: { children: React.ReactNode }) => {
  const { tier } = usePerf();
  const { motion } = useFx(), still = useStill();
  useEffect(() => { document.documentElement.dataset.perf = tier; }, [tier]);
  useEffect(() => { document.documentElement.toggleAttribute("data-calm-cards", !motion); }, [motion]);
  useEffect(() => { document.documentElement.toggleAttribute("data-still", still); }, [still]);
  useEffect(() => syncTilt(), []);
  useEffect(() => watchRolling(), []);
  return <MotionConfig reducedMotion={tier === "low" || still ? "always" : "never"}>{children}</MotionConfig>;
};
