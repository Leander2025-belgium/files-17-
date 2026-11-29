import Link from "next/link";

export function AdminHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="type-wide text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, href, tone }: { label: string; value: string | number; hint?: string; href?: string; tone?: "warn" | "ok" }) {
  const inner = (
    <>
      <p className="text-xs text-muted">{label}</p>
      <p className={`type-wide mt-1 text-2xl tabular-nums ${tone === "warn" ? "text-amber-500" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  return href ? <Link href={href} className="panel block p-5 transition-colors hover:border-fg/30">{inner}</Link> : <div className="panel p-5">{inner}</div>;
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "ok" | "warn" | "bad" | "info" }) {
  const c = { neutral: "border-line text-muted", ok: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400", warn: "border-amber-500/40 text-amber-700 dark:text-amber-300", bad: "border-red-500/40 text-red-500", info: "border-electric/40 text-accent" }[tone];
  return <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${c}`}>{children}</span>;
}

export function Table({ head, children, empty }: { head: React.ReactNode[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-surface text-xs text-muted"><tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="p-6 text-center text-sm text-muted">Nog geen gegevens.</p>}
    </div>
  );
}

export const Td = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;

export function Section({ title, children, description }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="panel mb-6 p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
