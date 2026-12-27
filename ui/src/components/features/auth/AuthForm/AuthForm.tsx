"use client";

// La page d d-dkhla: formulaire f 9ews, w fanous 3D li kay-dwi l-bit. Kol khana 3amra -> l-fanous kay-che3el ktar,
// kol 7erf -> l-fanous kay-t-hezz chwiya, ghalat -> d-dow kay-tti, dkhoul -> d-dow kay-ghmer l-bit.
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { LangSwitcher } from "@/components/common/LangSwitcher/LangSwitcher";
import { FanousMark, Mishkat } from "@/components/features/auth/Mishkat/Mishkat";
import { NourMood } from "@/components/three/NourMood";
import { authService } from "@/services/api/authService";
import { useI18n } from "@/i18n/I18nProvider";
import { useFx } from "@/lib/fxPrefs";
import { usePerf } from "@/lib/perf";
import type { Fanous } from "@/lib/three/fanous";
import { useHydrated } from "@/lib/useHydrated";
import styles from "./AuthForm.module.css";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> { label: string; done: boolean; children?: React.ReactNode }
const Field = ({ label, done, children, ...input }: FieldProps) => {
  const id = useId();
  return (
    <div className={styles.field} data-done={done || undefined}>
      <label htmlFor={id}>{label}</label>
      <span className={styles.well} data-slab="well"><input id={id} {...input} />{children}</span>
    </div>
  );
};

export const AuthForm = () => {
  const router = useRouter();
  const { t, dir } = useI18n();
  const { tier } = usePerf();
  const { bg } = useFx();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(false);
  const [flat, setFlat] = useState(false); // l-3D ma bghatch t-tla3 f had l-jihaz
  const hydrated = useHydrated();

  const stage = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), fanous = useRef<Fanous | null>(null);
  const live = tier !== "low" && bg && !flat;

  const ok = { username: formData.username.trim().length > 1, email: /^\S+@\S+\.\S+$/.test(formData.email), password: formData.password.length > 5 };
  const fill = isLogin ? (+ok.email + +ok.password) / 2 : (+ok.username + +ok.email + +ok.password) / 3;
  const [focus, setFocus] = useState<string>("");
  // L-7ala dyal kol 7efra 3D (b tartib l-khanat f la page)
  const keys = isLogin ? (["email", "password"] as const) : (["username", "email", "password"] as const);
  const push = useRef<(f: Fanous) => void>(() => undefined);
  useEffect(() => {
    push.current = (f) => { f.setFill(fill); f.busy(busy); keys.forEach((k, i) => f.field(i, { count: formData[k].length, ok: ok[k], focus: focus === k })); };
    if (fanous.current) push.current(fanous.current);
  });
  const onScene = useCallback((f: Fanous | null) => { fanous.current = f; if (f) push.current(f); }, []);
  const onFail = useCallback(() => setFlat(true), []);
  const hold = (k: string) => ({ onFocus: () => setFocus(k), onBlur: () => setFocus((x) => (x === k ? "" : x)) });

  // Tilifoun, "Créer un compte": l-formulaire twil -> l-bsat "Made by" kay-t7eyyed mn fo9 l-bouton t-ta7tani
  useEffect(() => {
    if (isLogin || !hydrated || !window.matchMedia("(max-width: 860px)").matches) return;
    const rug = document.querySelector("[data-flying-banner]");
    rug?.setAttribute("data-veil", "");
    return () => rug?.removeAttribute("data-veil");
  }, [isLogin, hydrated]);

  const write = (k: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [k]: e.target.value });
    fanous.current?.kick(0.05);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = isLogin
        ? await authService.login({ email: formData.email, password: formData.password })
        : await authService.register(formData);
      localStorage.setItem("token", res.token);
      // L-lou7a 3D kat-t7ell b7al bab: nos tanya 9bel ma n-dkhlou (bla 3D: nichan)
      if (fanous.current) { router.prefetch("/home"); fanous.current.signal("enter"); await new Promise((r) => setTimeout(r, 520)); }
      router.push("/home");
    } catch {
      fanous.current?.signal("error");
      setError(t("auth.error"));
      setBusy(false);
    }
  };

  // L-lou7a kat-dour; f nos d-dawra (l-wejh ma kay-banch) l-khanat kay-t-beddlou. Bla 3D: nichan.
  const toggle = () => {
    const swap = () => flushSync(() => { setIsLogin((v) => !v); setError(""); });
    if (fanous.current) { fanous.current.kick(0.5); fanous.current.flip(swap); } else swap();
  };

  if (!hydrated) return null;

  return (
    <div ref={stage} className={styles.stage}>
      <NourMood still={live} />
      <Mishkat live={live} rtl={dir === "rtl"} slot={slot} stage={stage} panel={panel} onScene={onScene} onFail={onFail} />

      <div className={styles.lang}><LangSwitcher /></div>
      <div ref={slot} className={styles.slot} data-flat={!live || undefined}>{!live && <FanousMark />}</div>

      <div ref={panel} className={styles.panel} data-panel>
        <svg className={styles.arch} viewBox="0 0 440 120" preserveAspectRatio="none" aria-hidden>
          <path className={styles.sheet} d="M1 121V96C1 52 78 46 142 30 178 21 204 14 220 1c16 13 42 20 78 29 64 16 141 22 141 66v25" />
          <path className={styles.thread} d="M10 121V99c0-37 72-41 136-57 34-8 58-16 74-29 16 13 40 21 74 29 64 16 136 20 136 57v22" />
        </svg>
        <div className={styles.body}>
          <p className={`quran-text ${styles.verse}`} data-lift="10">ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ</p>

          <h1 key={isLogin ? "l" : "r"} className={styles.title} data-lift="16">{isLogin ? t("auth.welcome") : t("auth.create")}</h1>
          <p className={styles.subtitle}>{t("auth.subtitle")}</p>

          {error && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert" className={styles.error}>{error}</motion.p>}

          <form className={styles.form} onSubmit={handleSubmit}>
            {!isLogin && <Field label={t("auth.username")} type="text" autoComplete="username" value={formData.username} onChange={write("username")} done={ok.username} {...hold("username")} required />}
            <Field label={t("auth.email")} type="email" autoComplete="email" placeholder="nom@mail.com" value={formData.email} onChange={write("email")} done={ok.email} {...hold("email")} required />
            <Field label={t("auth.password")} type={seen ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} placeholder="••••••••"
              value={formData.password} onChange={write("password")} done={ok.password} {...hold("password")} required>
              <button type="button" className={styles.eye} aria-label={t(seen ? "auth.hide" : "auth.show")} aria-pressed={seen} onClick={() => setSeen(!seen)}>
                {seen ? <EyeOff size={19} aria-hidden /> : <Eye size={19} aria-hidden />}
              </button>
            </Field>

            <button type="submit" className={`btn-gold ${styles.submit}`} data-slab="button" disabled={busy}>
              {busy && <Loader2 size={18} className={styles.spin} />}
              {isLogin ? t("auth.login") : t("auth.register")}
            </button>
          </form>

          <button type="button" className={styles.toggleText} onClick={toggle}>
            {isLogin ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
            <span>{isLogin ? t("auth.register") : t("auth.login")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
