// L-bdya dyal l-app: "Shamsa", chems d dheb men9oucha (Blender: ui/tools/shamsa) kat-tle3 mn d-dlam, w l-app kat-t-7ell mn d-dow dyalha.
//  - HTML + CSS + 4 tsawer: katban m3a awwel frame, bla JS w bla 3D. L-7araka kolha transform / opacity (l-GPU bo7do): ma kat-t-gele3-ch mli l-JS kay-t-charja.
//  - BootEnd.tsx (React) kay-sali-ha mli l-app wajda. Ila l-JS ma ja-ch ga3, WATCH (script f l-HTML) howa li kay-saliha: 3emmerha ma kat-b9a wa9fa.
import styles from "./Boot.module.css";

/* Kay-khdem 9bel React:
   - rje3na f nefs s-session (reload, version jdida...): version 9sira (data-quick)
   - fichier d l-app ma t-charja-ch (version 9dima t-mes7et mn s-serveur, réseau t-9te3): n-3awdo n-charjiw merra wa7da, bo7dna
   - 12 s w l-app mazal ma bdat: bouton "3awd" (kay-khdem bla React) */
const WATCH = `(function(){var b=document.getElementById("boot"),k="ltd.boot.retry",s={get:function(){try{return+sessionStorage.getItem(k)||0}catch(e){return 0}},set:function(){try{sessionStorage.setItem(k,Date.now())}catch(e){}}};
if(!b)return;try{b.dataset.lang=localStorage.getItem("ltd.lang")||"fr";if(sessionStorage.getItem("ltd.life"))b.dataset.quick=""}catch(e){}
function help(){if(!b.hasAttribute("data-out"))b.dataset.slow=""}
window.__boot={t:Date.now(),end:function(){clearTimeout(id);window.removeEventListener("error",bad,true)}};
function bad(e){var t=e.target,u=t&&(t.src||t.href);if(!u||!/\\/_next\\/static\\//.test(u)||!/^(SCRIPT|LINK)$/.test(t.tagName))return;if(Date.now()-s.get()>60000&&navigator.onLine!==false){s.set();location.reload()}else help()}
window.addEventListener("error",bad,true);var id=setTimeout(help,12000);
b.querySelector("button").addEventListener("click",function(){location.reload()})})()`;

const SAY = {
  fr: { meaning: "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux", slow: "La connexion est lente.", again: "Réessayer" },
  en: { meaning: "In the name of Allah, the Most Gracious, the Most Merciful", slow: "The connection is slow.", again: "Try again" },
  ar: { meaning: "", slow: "الاتصال بطيء.", again: "أعد المحاولة" },
} as const;
const LANGS = ["fr", "en", "ar"] as const;

export const Boot = () => (
  <>
    <div id="boot" className={styles.boot} role="status" data-lang="fr" suppressHydrationWarning>
      <div className={styles.stage} aria-hidden>
        <i className={styles.dawn} />
        <div className={styles.disc}>
          <i className={styles.rays} /><i className={`${styles.rays} ${styles.back}`} />
          {/* eslint-disable @next/next/no-img-element -- khasshom y-bdaw m3a l-HTML, bla l-optimiseur */}
          <span className={`${styles.ring} ${styles.crown}`}><img src="/boot/crown.webp" alt="" width={1106} height={1106} fetchPriority="high" decoding="async" /></span>
          <span className={`${styles.ring} ${styles.belt}`}><img src="/boot/belt.webp" alt="" width={764} height={764} fetchPriority="high" decoding="async" /></span>
          <span className={`${styles.ring} ${styles.heart}`}><img src="/boot/heart.webp" alt="" width={424} height={424} fetchPriority="high" decoding="async" /></span>
          <i className={styles.sun} />
        </div>
      </div>
      <div className={styles.words}>
        <span className={styles.wipe}><span><img src="/boot/basmala.webp" alt="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" width={1000} height={305} fetchPriority="high" decoding="async" /></span></span>
        {/* eslint-enable @next/next/no-img-element */}
        {LANGS.map((l) => SAY[l].meaning && <p key={l} className={styles.meaning} data-l={l} lang={l}>{SAY[l].meaning}</p>)}
        <div className={styles.help}>
          {LANGS.map((l) => <p key={l} data-l={l} lang={l}>{SAY[l].slow}</p>)}
          <button type="button" className={styles.again}>{LANGS.map((l) => <span key={l} data-l={l} lang={l}>{SAY[l].again}</span>)}</button>
        </div>
      </div>
      <i className={styles.flood} aria-hidden />
    </div>
    <script dangerouslySetInnerHTML={{ __html: WATCH }} />
  </>
);
