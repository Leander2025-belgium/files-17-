// Orbit's original UI icon set — 24px grid, 1.6px stroke, rounded joins.
type P = { className?: string; title?: string };
const base = (d: React.ReactNode, { className = "h-5 w-5", title }: P) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
    {title ? <title>{title}</title> : null}
    {d}
  </svg>
);
export const IconSearch = (p: P) => base(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>, p);
export const IconBag = (p: P) => base(<><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8a3 3 0 0 1 6 0" /></>, p);
export const IconUser = (p: P) => base(<><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5" /></>, p);
export const IconHeart = ({ filled, ...p }: P & { filled?: boolean }) => base(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={filled ? "currentColor" : "none"} />, p);
export const IconCompare = (p: P) => base(<><path d="M8 4v16M16 4v16" /><path d="M4 8h4M16 16h4" /></>, p);
export const IconClose = (p: P) => base(<path d="M6 6l12 12M18 6L6 18" />, p);
export const IconMenu = (p: P) => base(<path d="M4 8h16M4 16h16" />, p);
export const IconSun = (p: P) => base(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>, p);
export const IconMoon = (p: P) => base(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />, p);
export const IconChevron = (p: P) => base(<path d="M9 6l6 6-6 6" />, p);
export const IconChevronDown = (p: P) => base(<path d="M6 9l6 6 6-6" />, p);
export const IconCheck = (p: P) => base(<path d="M5 12.5l4.5 4.5L19 7.5" />, p);
export const IconGlobe = (p: P) => base(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.4 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.4-3.5-8.5s1-6 3.5-8.5z" /></>, p);
export const IconPlus = (p: P) => base(<path d="M12 5v14M5 12h14" />, p);
export const IconMinus = (p: P) => base(<path d="M5 12h14" />, p);
export const IconTrash = (p: P) => base(<><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" /></>, p);
export const IconZoom = (p: P) => base(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5" /></>, p);
export const IconPlay = (p: P) => base(<path d="M8 5.5v13l11-6.5z" />, p);
export const IconLock = (p: P) => base(<><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>, p);
export const IconShield = (p: P) => base(<path d="M12 3l7 3v5.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V6z" />, p);
export const IconCpu = (p: P) => base(<><rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" /></>, p);
export const IconBell = (p: P) => base(<><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>, p);
export const IconDownload = (p: P) => base(<><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" /><path d="M5 19h14" /></>, p);
export const IconArrowLeft = (p: P) => base(<path d="M15 6l-6 6 6 6" />, p);
export const IconInfo = (p: P) => base(<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></>, p);
