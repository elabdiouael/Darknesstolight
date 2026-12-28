"use client";

import React, { Suspense } from "react";
// 9bel ay animation: bla WAAPI f iOS/Safari (flash d frame wa7d f l-akhir dyal l-animations)
import "@/lib/motionWebkit";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ToastProvider } from "@/components/common/Toast/Toast";
import { CelebrationProvider } from "@/components/common/Celebration/Celebration";
import { BootEnd } from "@/components/common/Boot/BootEnd";
import { PerfRoot } from "@/components/common/Perf/Perf";
import { FxPointer } from "@/components/common/Ambient/FxPointer";
import { TouchBloom } from "@/components/common/Ambient/TouchBloom";
import { NourBackground } from "@/components/three/NourBackground";
import { FlyingBanner } from "@/components/common/FlyingBanner/FlyingBanner";
import { PwaRegister } from "@/components/common/PwaRegister/PwaRegister";
import { ViewportLock } from "@/components/common/ViewportLock/ViewportLock";

export const Providers = ({ children }: { children: React.ReactNode }) => (
  <PerfRoot>
    <I18nProvider>
      <ToastProvider>
        <CelebrationProvider>
          <PwaRegister />
          <ViewportLock />
          {/* Background 3D: mount wa7ed l-app kamla -> ma kayt3awdch yt-bna f kol navigation */}
          <NourBackground />
          {children}
          {/* usePathname f les pages dynamiques (/khatma/[id]) khasso Suspense f l-prerender */}
          <Suspense fallback={null}><FlyingBanner /></Suspense>
          <FxPointer />
          <TouchBloom />
          <BootEnd />
        </CelebrationProvider>
      </ToastProvider>
    </I18nProvider>
  </PerfRoot>
);