import Link from "next/link";
import styles from "@/app/home.module.css";

export default function PlannerHeader({ current }: { current: "Overview" | "Calendar" | "Review" }) {
  return (
    <header className={styles.bar}>
      <Link className={styles.brand} href="/"><svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="3"><path d="M16 2v28M2 16h28M6 6l20 20M6 26L26 6" /></svg> Almanac</Link>
      <nav aria-label="Main navigation">
        {Object.entries({ Overview: "/", Calendar: "/calendar", Review: "/review" }).map(([label, href]) => (
          <Link key={href} href={href} aria-current={current === label ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
