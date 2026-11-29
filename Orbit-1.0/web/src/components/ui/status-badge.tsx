import { statusTone } from "@/lib/status";

const tones = {
  neutral: "border-line text-muted",
  info: "border-electric/40 text-accent",
  success: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
  warning: "border-amber-500/40 text-amber-700 dark:text-amber-300",
  danger: "border-red-500/40 text-red-600 dark:text-red-400",
};

export function StatusBadge({ status, label, className = "" }: { status: string; label: string; className?: string }) {
  const tone = statusTone(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  );
}
