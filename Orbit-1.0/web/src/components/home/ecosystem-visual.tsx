"use client";
import Image from "next/image";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

type Node = { key: string; label: string; body: string; image: string; href: string };

/** Animated orbital diagram: every product line orbits Orbit OS. */
export function EcosystemVisual({ nodes, centerLabel }: { nodes: Node[]; centerLabel: string }) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const n = nodes.length;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="relative mx-auto aspect-square w-full max-w-[560px]">
        <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden>
          <ellipse cx="200" cy="200" rx="168" ry="168" fill="none" stroke="rgb(var(--line))" strokeWidth="1" />
          <ellipse cx="200" cy="200" rx="120" ry="120" fill="none" stroke="rgb(var(--line))" strokeDasharray="2 6" />
          <motion.circle cx="200" cy="200" r="168" fill="none" stroke="#2E7BFF" strokeWidth="2" strokeDasharray="90 966" animate={reduce ? undefined : { strokeDashoffset: [0, -1056] }} transition={{ duration: 24, repeat: Infinity, ease: "linear" }} />
        </svg>
        <div className="absolute left-1/2 top-1/2 grid h-28 w-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-electric/50 bg-surface text-center shadow-[0_0_80px_rgba(46,123,255,0.25)]">
          <span className="type-wide px-2 text-sm">{centerLabel}</span>
        </div>
        {nodes.map((node, i) => {
          const a = (i / n) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + Math.cos(a) * 42;
          const y = 50 + Math.sin(a) * 42;
          const on = active === i;
          return (
            <button
              key={node.key}
              type="button"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              aria-pressed={on}
              className={`absolute grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-surface transition-all duration-300 sm:h-28 sm:w-28 ${on ? "scale-110 border-electric shadow-[0_0_40px_rgba(46,123,255,0.35)]" : "border-line"}`}
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <span className="relative h-11 w-12 sm:h-20 sm:w-24"><Image src={node.image} alt="" fill sizes="96px" className="object-contain" /></span>
              <span className="sr-only">{node.label}</span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        <motion.div key={active} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
          <h3 className="type-wide text-3xl">{nodes[active].label}</h3>
          <p className="mt-3 text-[17px] text-muted">{nodes[active].body}</p>
          <a href={nodes[active].href} className="link mt-4 inline-block">{nodes[active].label}</a>
        </motion.div>
        <ul className="mt-8 flex flex-wrap gap-2">
          {nodes.map((node, i) => (
            <li key={node.key}>
              <button type="button" onClick={() => setActive(i)} className={`rounded-full border px-3 py-1.5 text-sm ${active === i ? "border-electric text-accent" : "border-line text-muted hover:text-fg"}`}>{node.label}</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
