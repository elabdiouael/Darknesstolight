// Skeleton dyal page (f blasst l-blanc) mli page dynamique (khatma, catégorie perso) kat-tsenna s-serveur.
// Server component: bla JS, kayban f nefs l-frame dyal l-navigation.
import styles from "./RouteSkeleton.module.css";

export const RouteSkeleton = ({ variant = "session" }: { variant?: "session" | "reader" }) => (
  <div className={styles.wrap} data-variant={variant} aria-busy="true" aria-live="polite">
    <div className={`glass-panel ${styles.head}`}>
      <i className={styles.icon} />
      <div className={styles.lines}><i /><i /></div>
    </div>
    <div className={`glass-panel ${styles.body}`}>
      <i /><i /><i /><i />
    </div>
  </div>
);
