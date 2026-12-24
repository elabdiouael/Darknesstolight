"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Smartphone } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import styles from "./PwaRegister.module.css";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

function subscribePrompt(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

function getPromptSnapshot() {
  return deferredPrompt;
}

/** Kay-sjel Service Worker (/sw.js) w kay-khzen event dyal Install App mn awel la7da */
export const PwaRegister = () => {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* ignore in dev */
      });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      notify();
    };

    const onInstalled = () => {
      deferredPrompt = null;
      notify();
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return null;
};

const LABELS = {
  fr: {
    title: "Application mobile & Raccourci",
    installBtn: "Installer sur l'écran d'accueil",
    iosHint: "Sur iPhone : appuyez sur Partager ⬆ puis « Sur l'écran d'accueil »",
    browserHint: "Menu du navigateur (⋮) → « Installer l'application » ou « Ajouter à l'écran d'accueil »",
  },
  ar: {
    title: "تطبيق الهاتف واختصار الشاشة",
    installBtn: "تثبيت التطبيق على الشاشة الرئيسية",
    iosHint: "على آيفون: اضغط مشاركة ⬆ ثم «إضافة إلى الشاشة الرئيسية»",
    browserHint: "قائمة المتصفح (⋮) ← «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية»",
  },
  en: {
    title: "Mobile App & Home Shortcut",
    installBtn: "Install on Home Screen",
    iosHint: "On iPhone: tap Share ⬆ then “Add to Home Screen”",
    browserHint: "Browser menu (⋮) → “Install app” or “Add to Home screen”",
  },
} as const;

export const PwaInstallCard = () => {
  const { lang } = useI18n();
  const promptEvent = useSyncExternalStore(subscribePrompt, getPromptSnapshot, () => null);
  const [standalone, setStandalone] = useState(true);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setStandalone(isStandalone);
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));
  }, []);

  if (standalone) return null;

  const copy = LABELS[lang] ?? LABELS.fr;

  const handleInstall = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const res = await promptEvent.userChoice;
    if (res.outcome === "accepted") {
      deferredPrompt = null;
      notify();
      setStandalone(true);
    }
  };

  return (
    <div className={styles.card} data-bare>
      <span className={styles.label}>
        <Smartphone size={15} /> {copy.title}
      </span>
      {promptEvent ? (
        <button type="button" className={styles.installBtn} onClick={handleInstall}>
          <Download size={14} /> {copy.installBtn}
        </button>
      ) : (
        <small className={styles.hint}>{isIos ? copy.iosHint : copy.browserHint}</small>
      )}
    </div>
  );
};
