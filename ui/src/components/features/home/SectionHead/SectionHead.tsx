// 3onwan wa7ed l ga3 l-a9sam dyal l'accueil: 3onwan f l-west w khett d-dhab mn l-jnab (b7al ras s-soura f l-mushaf).
import styles from "./SectionHead.module.css";

export const SectionHead = ({ title, sub }: { title: string; sub?: string }) => (
  <header className={styles.head} data-gate="">
    <h2>{title}</h2>
    {sub && <p>{sub}</p>}
  </header>
);
