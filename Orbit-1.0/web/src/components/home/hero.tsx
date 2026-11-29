"use client";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

type Props = { title: string; subtitle: string; body: string; cta: string; secondary: string; images: { src: string; alt: string }[] };

// The single orchestrated moment of the site: the orbit ring draws itself around the product family.
export function Hero({ title, subtitle, body, cta, secondary, images }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const tilt = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, 18]);
  const lift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [0, -120]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section ref={ref} className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-void text-silver-100">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_55%_at_50%_62%,rgba(46,123,255,0.22),transparent_70%)]" />
      <div className="shell relative z-10 pt-16 text-center sm:pt-24">
        <motion.h1
          className="type-display text-display-xl"
          initial={reduce ? false : { opacity: 0, letterSpacing: "0.04em" }}
          animate={{ opacity: 1, letterSpacing: "-0.035em" }}
          transition={{ duration: 1.4, ease }}
        >
          {title}
        </motion.h1>
        <motion.p className="type-wide mt-4 text-display-sm text-silver-300" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.9 }}>
          {subtitle}
        </motion.p>
        <motion.p className="mx-auto mt-5 max-w-xl text-[17px] text-silver-400" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 0.9 }}>
          {body}
        </motion.p>
        <motion.div className="mt-8 flex flex-wrap justify-center gap-3" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 0.8 }}>
          <Link href="/store" className="btn-primary">{cta}</Link>
          <Link href="/os" className="btn border border-white/25 text-white hover:border-white/60">{secondary}</Link>
        </motion.div>
      </div>

      <motion.div className="relative mx-auto mt-6 w-full max-w-6xl flex-1 [perspective:1600px]" style={{ y: lift, opacity: fade }}>
        <motion.svg viewBox="0 0 1200 520" className="absolute inset-x-0 top-[6%] mx-auto w-full" aria-hidden style={{ rotateX: tilt }}>
          <defs>
            <linearGradient id="hero-ring" x1="0" x2="1">
              <stop offset="0" stopColor="#2E7BFF" stopOpacity="0" />
              <stop offset="0.35" stopColor="#2E7BFF" />
              <stop offset="0.7" stopColor="#7DB2FF" />
              <stop offset="1" stopColor="#2E7BFF" stopOpacity="0.1" />
            </linearGradient>
            <filter id="hero-glow"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <motion.ellipse cx="600" cy="270" rx="540" ry="150" fill="none" stroke="url(#hero-ring)" strokeWidth="10" filter="url(#hero-glow)" opacity="0.5" transform="rotate(-8 600 270)"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease, delay: 0.3 }} />
          <motion.ellipse cx="600" cy="270" rx="540" ry="150" fill="none" stroke="url(#hero-ring)" strokeWidth="2.5" transform="rotate(-8 600 270)"
            initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, ease, delay: 0.3 }} />
        </motion.svg>
        <div className="relative mx-auto grid h-full max-w-5xl grid-cols-3 items-end gap-2 px-4 pb-10 pt-[8%] sm:gap-6">
          {images.slice(0, 3).map((img, i) => (
            <motion.div
              key={img.src}
              className={`relative aspect-[4/3] ${i === 1 ? "z-10 scale-[1.25]" : "opacity-90"}`}
              initial={reduce ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: i === 1 ? 1 : 0.9, y: 0 }}
              transition={{ delay: 1.1 + i * 0.15, duration: 1.1, ease }}
            >
              <Image src={img.src} alt={img.alt} fill priority sizes="(max-width: 768px) 33vw, 380px" className="object-contain" />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
