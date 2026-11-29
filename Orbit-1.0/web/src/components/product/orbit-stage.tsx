"use client";
import Image from "next/image";
import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";

/**
 * Cinematic product stage: the product floats inside a tilted orbital ring.
 * The ring and product respond to scroll (parallax) and pointer (subtle 3D tilt).
 */
export function OrbitStage({ src, alt, priority = false, className = "", ring = true, sizes = "(max-width: 768px) 100vw, 60vw" }: { src: string; alt: string; priority?: boolean; className?: string; ring?: boolean; sizes?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, -40]);
  const ringTilt = useTransform(scrollYProgress, [0, 1], reduce ? [68, 68] : [74, 60]);
  const ringRotate = useTransform(scrollYProgress, [0, 1], reduce ? [-14, -14] : [-24, -4]);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), { stiffness: 120, damping: 18 });

  return (
    <div
      ref={ref}
      className={`relative [perspective:1400px] ${className}`}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {ring && (
        <motion.div aria-hidden className="pointer-events-none absolute inset-[6%] [transform-style:preserve-3d]" style={{ rotateX: ringTilt, rotateZ: ringRotate }}>
          <div className="absolute inset-0 rounded-full border border-electric/50 shadow-[0_0_60px_rgba(46,123,255,0.25)]" />
          <div className="absolute inset-0 animate-orbit-slow">
            <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric shadow-[0_0_16px_4px_rgba(46,123,255,0.6)]" />
          </div>
        </motion.div>
      )}
      <motion.div className="relative aspect-[4/3] w-full" style={{ y, rotateX: rx, rotateY: ry }}>
        <Image src={src} alt={alt} fill priority={priority} sizes={sizes} className="object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,0.45)]" />
      </motion.div>
    </div>
  );
}
