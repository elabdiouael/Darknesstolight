"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useNourHold } from "@/lib/three/useNourHold";
import styles from "./Modal.module.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: number;
}

const noopSub = () => () => {};

export const Modal = ({ open, onClose, title, children, width = 520 }: ModalProps) => {
  // Portal f body: bla hakka l-dock dyal t-tilifoun (z-index 60, barra l-contexte dyal <main>) kay-ghetti l-pied dyal l-modal
  const mounted = useSyncExternalStore(noopSub, () => true, () => false);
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
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`glass-panel ${styles.panel}`}
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 40, scale: 0.94, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={styles.halo} aria-hidden />
            {title && (
              <header className={styles.header}>
                <h3 className={styles.title}>{title}</h3>
                <button className="icon-btn" onClick={onClose} aria-label="close"><X size={18} /></button>
              </header>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};