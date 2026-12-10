"use client";

// Wrapper dyal Web Speech API (SpeechRecognition) b l-3arbiya + niveau dyal l-mic (bach l-orb y-t7errek m3a s-sawt)
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface RecResult { isFinal: boolean; 0: { transcript: string } }
interface RecEvent { resultIndex: number; results: ArrayLike<RecResult> }
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecCtor = new () => Recognition;

const getCtor = (): RecCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const noopSubscribe = () => () => {};

/** Tilifoun / tablette: l-mic ma kay-t-9semch bin getUserMedia w SpeechRecognition
 *  (iOS: l-reconnaissance ma kat-sma3 walo; Android: erreur "audio-capture") -> bla meter f tilifoun */
const isTouchDevice = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

const norm = (x: string) => x.replace(/\s+/g, " ").trim();

/** Android Chrome (continuous): kol résultat kay-3awd l-ktaba li 9bel ("a", "a b", "a b c") -> n-dmjo bla tikrar */
const mergeResults = (parts: string[]) => {
  let acc = "";
  for (const raw of parts) {
    const tr = norm(raw);
    if (!tr) continue;
    if (!acc) { acc = tr; continue; }
    if (tr.startsWith(acc)) acc = tr;          // résultat jdid kay-kemmel l-9dim
    else if (acc.endsWith(tr)) continue;       // nefs l-9it3a m3awda
    else acc = `${acc} ${tr}`;
  }
  return acc;
};

/** Wach l-navigateur kay-supporti l-reconnaissance vocale (Chrome, Edge, Safari) */
export const useSpeechSupported = () => useSyncExternalStore(noopSubscribe, () => !!getCtor(), () => false);

export type SpeechError = "denied" | "network" | "nospeech" | "other";

interface Options {
  lang?: string;
  onText: (text: string) => void;   // transcript kaml (final + interim)
  onEnd: () => void;                // l-reconnaissance wqfat (silence, stop...)
}

export const useSpeech = ({ lang = "ar-SA", onText, onEnd }: Options) => {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<SpeechError | null>(null);
  const rec = useRef<Recognition | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const levelEl = useRef<HTMLElement | null>(null);
  const handlers = useRef({ onText, onEnd });
  /** L-user wqef b yeddo (machi silence) */
  const userStop = useRef(false);
  /** Ktaba dyal les sessions li salaw (restart automatique) */
  const base = useRef("");
  const restarts = useRef(0);
  const pulse = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { handlers.current = { onText, onEnd }; });

  const stopMeter = useCallback(() => {
    cancelAnimationFrame(raf.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
    levelEl.current?.style.setProperty("--lvl", "0");
  }, []);

  // Niveau dyal s-sawt -> CSS var --lvl (0..1) f l-element (bla re-render)
  const startMeter = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const ctx = new AudioContext();
      audioCtx.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let smooth = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        smooth = smooth * 0.75 + Math.min(1, rms * 4) * 0.25;
        levelEl.current?.style.setProperty("--lvl", smooth.toFixed(3));
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      /* l-meter machi daroori — l-reconnaissance t9der tkhdem bla bih */
    }
  }, []);

  const stop = useCallback(() => {
    userStop.current = true;
    rec.current?.stop();
    stopMeter();
  }, [stopMeter]);

  // Tilifoun: bla meter 7a9i -> "nabda" sghira f kol kelma tsem3at
  const bump = useCallback(() => {
    const el = levelEl.current;
    if (!el) return;
    el.style.setProperty("--lvl", "0.7");
    if (pulse.current) clearTimeout(pulse.current);
    pulse.current = setTimeout(() => el.style.setProperty("--lvl", "0.12"), 260);
  }, []);

  const relaunch = useRef<(first: boolean) => void>(() => {});
  const launch = useCallback((first: boolean) => {
    const Ctor = getCtor();
    if (!Ctor) { setError("other"); handlers.current.onEnd(); return; }
    const touch = isTouchDevice();
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let fatal = false;
    let gotText = false;
    r.onresult = (e) => {
      const parts: string[] = [];
      for (let i = 0; i < e.results.length; i++) parts.push(e.results[i][0].transcript);
      const cur = mergeResults(parts);
      if (cur) gotText = true;
      handlers.current.onText(norm(`${base.current} ${cur}`));
      if (touch) bump();
      // Session jdida (ba3d restart) kat-bda mn s-sifr: n-7fdo ach tsem3 f base f onend
      (r as unknown as { _txt?: string })._txt = cur;
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "network" || e.error === "audio-capture") fatal = true;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied"
        : e.error === "network" ? "network" : e.error === "no-speech" ? "nospeech" : e.error === "aborted" ? null : "other");
    };
    r.onend = () => {
      if (rec.current !== r) return;
      const txt = (r as unknown as { _txt?: string })._txt ?? "";
      if (txt) base.current = norm(`${base.current} ${txt}`);
      // Tilifoun (Android / iOS) kay-wqef l-reconnaissance mor chwiya d s-silence wakha continuous:
      // ila l-user ma wqefch b yeddo -> n-kemlo f nefs t-tasmi3 (max 6 merrat)
      if (!userStop.current && !fatal && restarts.current < 6 && (gotText || restarts.current < 2)) {
        restarts.current += 1;
        try { relaunch.current(false); return; } catch { /* kan-sdo t7t */ }
      }
      rec.current = null;
      setListening(false);
      stopMeter();
      handlers.current.onEnd();
    };
    rec.current = r;
    r.start();
    if (first) {
      setListening(true);
      // Meter 7a9i ghir f PC (f tilifoun kay-khte9 l-mic mn l-reconnaissance)
      if (!touch) startMeter();
      else levelEl.current?.style.setProperty("--lvl", "0.12");
    }
  }, [lang, startMeter, stopMeter, bump]);
  useEffect(() => { relaunch.current = launch; }, [launch]);

  const start = useCallback(() => {
    const old = rec.current;
    rec.current = null;
    if (old) { old.onend = null; old.abort(); }
    setError(null);
    userStop.current = false;
    base.current = "";
    restarts.current = 0;
    try {
      launch(true);
    } catch {
      setError("other");
      setListening(false);
    }
  }, [launch]);

  // Cleanup mli l-composant kaytsedd
  useEffect(() => () => {
    const r = rec.current;
    rec.current = null;
    if (r) { r.onend = null; r.abort(); }
    if (pulse.current) clearTimeout(pulse.current);
    stopMeter();
  }, [stopMeter]);

  // Ref callback: l-element li kayt-7rek m3a s-sawt (CSS var --lvl)
  const attachMeter = useCallback((el: HTMLElement | null) => { levelEl.current = el; }, []);

  return { listening, error, start, stop, attachMeter };
};