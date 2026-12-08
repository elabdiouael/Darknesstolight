"use client";

// Sheet: f tilifoun = bottom sheet (kat-tjbed l-te7t bach tseddha), f PC = panneau f west l-écran.
// Portal f body + scroll lock + Escape. Kay-sta3mlouh /asma w /qissas.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { useNourHold } from "@/lib/three/useNourHold";
import styles from "./Sheet.module.css";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  tone?: string;
  wide?: boolean;
}

export const Sheet = ({ open, onClose, label, children, tone, wide }: SheetProps) => {
  const drag = useDragControls();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useNourHold(open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={styles.root} key="sheet">
          <motion.div className={styles.backdrop} onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
          <motion.div
            role="dialog" aria-modal="true" aria-label={label}
            className={`${styles.panel} ${wide ? styles.wide : ""}`}
            style={tone ? ({ "--tone": tone } as React.CSSProperties) : undefined}
            initial={{ y: "100%", opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 34, mass: 0.8 }}
            drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}
          >
            <div className={styles.grabZone} onPointerDown={(e) => drag.start(e)} aria-hidden><span /></div>
            <button className={`icon-btn ${styles.close}`} onClick={onClose} aria-label={label ? `✕ ${label}` : "close"}><X size={17} /></button>
            <div className={styles.body}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
