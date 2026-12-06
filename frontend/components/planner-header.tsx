import Link from "next/link";
import styles from "@/app/home.module.css";

export default function PlannerHeader({ current }: { current: "Overview" | "Calendar" | "Review" }) {
  return (
    <header className={styles.bar}>
      <Link className={styles.brand} href="/"><span aria-hidden="true">✳</span> Almanac</Link>
      <nav aria-label="Main navigation">
        {Object.entries({ Overview: "/", Calendar: "/calendar", Review: "/review" }).map(([label, href]) => (
          <Link key={href} href={href} aria-current={current === label ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
