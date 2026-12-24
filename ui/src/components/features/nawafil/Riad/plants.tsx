// 8 nabatat dyal r-riad (viewBox 88 x 112, l-ard f y = 106). `.bloom` = l-juz2 li kay-t-fette7 lowel mor l-akhor.
import React from "react";
import type { PlantId } from "@/lib/nawafil";
import styles from "./Riad.module.css";

const at = (x: number, y: number, i: number): React.CSSProperties => ({ transformOrigin: `${x}px ${y}px`, "--b": i } as React.CSSProperties);
const star5 = (cx: number, cy: number, r: number) => `M${Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r * 0.42 : r;
  return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`;
}).join("L")}Z`;

const JASMINE: [number, number, number][] = [[24, 34, 5.4], [36, 22, 6], [47, 32, 5], [58, 18, 5.6], [68, 32, 6], [30, 50, 5], [62, 48, 5.2], [46, 12, 5]];
const CITRONS: [number, number, number][] = [[27, 42, 16], [45, 54, -8], [61, 38, -18], [44, 26, 6]];
const FRONDS = ["M45 40C35 24 19 21 6 31C20 28 32 32 45 40Z", "M45 40C55 24 71 21 84 31C70 28 58 32 45 40Z", "M45 40C32 34 17 38 10 53C21 43 33 41 45 40Z", "M45 40C58 34 73 38 80 53C69 43 57 41 45 40Z", "M45 40C36 28 28 14 18 11C24 24 33 34 45 40Z", "M45 40C54 28 62 14 72 11C66 24 57 34 45 40Z", "M45 40C40 26 41 12 46 3C51 13 50 27 45 40Z"];

export const Plant = ({ id }: { id: PlantId }) => {
  switch (id) {
    case "duha": return (
      <>
        <path d="M44 106C41 86 47 66 44 40" fill="none" stroke="#3c8f4d" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M44 88C31 87 23 78 21 66C34 67 43 75 44 88Z" fill="#3f9a55" /><path d="M45 74C58 72 66 63 67 51C54 53 46 61 45 74Z" fill="#59b56a" />
        <g className={styles.bloom} style={at(44, 32, 0)}>
          {Array.from({ length: 12 }, (_, i) => <path key={i} d="M44 32C37 21 38 11 44 3C50 11 51 21 44 32Z" transform={`rotate(${i * 30} 44 32)`} fill={i % 2 ? "#ffc93c" : "#f3a81c"} />)}
          <circle cx="44" cy="32" r="10.5" fill="#4d290e" /><circle cx="44" cy="32" r="6.4" fill="#7a4418" />
        </g>
      </>
    );
    case "asr": return (
      <>
        <path d="M34 106C39 95 34 87 39 75L29 59L34 56L42 68L43 52H47L48 68L57 55L62 58L50 76C53 87 48 95 54 106Z" fill="#8d6c4c" />
        <g fill="#5f8258"><ellipse cx="26" cy="46" rx="18" ry="13" /><ellipse cx="62" cy="46" rx="18" ry="13" /><ellipse cx="44" cy="30" rx="22" ry="17" /></g>
        <g fill="#83a576"><ellipse cx="22" cy="42" rx="10" ry="6" /><ellipse cx="58" cy="42" rx="11" ry="6" /><ellipse cx="38" cy="24" rx="13" ry="8" /></g>
        {[[24, 52], [36, 40], [52, 34], [66, 50], [44, 48], [56, 22]].map(([x, y], i) => <ellipse key={i} className={styles.bloom} style={at(x, y, i)} cx={x} cy={y} rx="2.9" ry="3.9" fill={i % 2 ? "#33254a" : "#b9c651"} />)}
      </>
    );
    case "witr": return (
      <>
        <rect x="41.5" y="88" width="5" height="18" fill="#6f4a2b" />
        <path d="M44 2C56 26 60 66 50 96C46 99 42 99 38 96C28 66 32 26 44 2Z" fill="#1f6a45" />
        <path d="M44 2C46 28 48 66 44 98C40 98 39 97 38 96C28 66 32 26 44 2Z" fill="#17553a" />
        <path d="M40 34C44 40 47 40 51 36M36 54C42 61 48 61 55 56M35 74C42 82 49 82 55 76" fill="none" stroke="#3f9a67" strokeWidth="1.6" strokeLinecap="round" />
        <path className={styles.bloom} style={at(44, 4, 1)} d={star5(44, 3, 6.5)} fill="#ffe9a6" />
      </>
    );
    case "qiyam": return (
      <>
        <path d="M43 106C40 84 30 66 24 36M44 106C44 80 46 60 47 14M45 106C49 84 60 66 68 34M43 90C38 76 32 66 30 52M46 92C52 76 58 66 62 50" fill="none" stroke="#2f7d4f" strokeWidth="2.4" strokeLinecap="round" />
        {[[34, 74, -40], [54, 76, 40], [40, 60, -30], [51, 58, 34], [30, 62, -50], [60, 64, 50], [44, 44, 0], [37, 40, -30], [56, 38, 30]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx="3.4" ry="7.5" fill={i % 2 ? "#3f9a5f" : "#2f7d4f"} transform={`rotate(${r} ${x} ${y})`} />)}
        {JASMINE.map(([x, y, r], i) => <g key={i} className={styles.bloom} style={at(x, y, i)}><circle cx={x} cy={y} r={r * 1.9} fill="#fff6cf" opacity="0.16" /><path d={star5(x, y, r)} fill="#fffdf0" /><circle cx={x} cy={y} r="1.3" fill="#e9b949" /></g>)}
      </>
    );
    case "wudu": return (
      <>
        <g className={styles.bloom} style={at(44, 82, 0)}>
          {[-66, -44, -22, 0, 22, 44, 66].map((a) => <path key={a} d="M44 82C36 70 37 56 44 46C51 56 52 70 44 82Z" transform={`rotate(${a} 44 82)`} fill="#f29bbb" />)}
        </g>
        <g className={styles.bloom} style={at(44, 82, 3)}>
          {[-48, -16, 16, 48].map((a) => <path key={a} d="M44 82C38 73 39 63 44 56C49 63 50 73 44 82Z" transform={`rotate(${a} 44 82)`} fill="#ffdbe7" />)}
          <ellipse cx="44" cy="77" rx="5" ry="4" fill="#ffd55e" />
        </g>
        <ellipse cx="21" cy="86" rx="11" ry="3.6" fill="#3f9a55" /><ellipse cx="68" cy="87" rx="10" ry="3.4" fill="#59b56a" />
      </>
    );
    case "masjid": return (
      <>
        <path d="M40 106C43 84 40 62 43 40H48C47 62 50 84 50 106Z" fill="#a47443" />
        <path d="M41 98H50M41.6 88H49.5M41.8 78H49M41.8 68H48.6M42 58H48.2M42.4 49H48" stroke="#6d4a26" strokeWidth="1.8" />
        {FRONDS.map((d, i) => <path key={d} d={d} fill={i % 2 ? "#3f9a55" : "#2c7d48"} />)}
        {[[38, 47], [41, 51], [36, 52], [52, 47], [49, 51], [54, 52]].map(([x, y], i) => <ellipse key={i} className={styles.bloom} style={at(x, y, i)} cx={x} cy={y} rx="2.6" ry="3.6" fill="#d9782b" />)}
      </>
    );
    case "sadaqa": return (
      <>
        {[-33, 33, -22, 22, -11, 11, 0].map((a, n) => (
          <g key={a} transform={`rotate(${a} 44 106)`}>
            <path d="M44 106V44" stroke="#b99134" strokeWidth="2" />
            <g className={styles.bloom} style={at(44, 46, n)}>
              {[0, 1, 2, 3, 4].map((k) => <g key={k} fill={k % 2 ? "#ffd768" : "#efb83c"}><ellipse cx="40.6" cy={44 - k * 6} rx="2.6" ry="4.4" transform={`rotate(-24 40.6 ${44 - k * 6})`} /><ellipse cx="47.4" cy={44 - k * 6} rx="2.6" ry="4.4" transform={`rotate(24 47.4 ${44 - k * 6})`} /></g>)}
              <ellipse cx="44" cy="15" rx="2.4" ry="4.4" fill="#ffe08a" />
            </g>
          </g>
        ))}
      </>
    );
    default: return (
      <>
        <path d="M40 106C42 92 40 84 42 72H47C48 84 47 92 50 106Z" fill="#82583a" />
        <g fill="#246e40"><circle cx="28" cy="46" r="19" /><circle cx="60" cy="44" r="19" /><circle cx="44" cy="28" r="20" /><circle cx="44" cy="56" r="17" /></g>
        <g fill="#3a9157"><circle cx="24" cy="38" r="8" /><circle cx="58" cy="34" r="8" /><circle cx="38" cy="18" r="8" /></g>
        {CITRONS.map(([x, y, r], i) => <g key={i} className={styles.bloom} style={at(x, y, i)}><path d={`M${x} ${y - 8}c5 0 7.4 5.6 6.4 10.4c-.8 4-3.6 5.4-6.4 9c-2.800 -3.600-5.600 -5-6.400 -9c-1-4.800 1.400 -10.400 6.400 -10.400Z`} transform={`rotate(${r} ${x} ${y})`} fill="#ffd63f" /><ellipse cx={x - 2} cy={y - 3} rx="1.6" ry="2.6" fill="#fff3b4" /></g>)}
      </>
    );
  }
};
