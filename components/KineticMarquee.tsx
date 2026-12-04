"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import React, { useRef } from "react";

const ITEMS = [
  "CORTES SELECCIONADOS",
  "YERBA BUENA · TUCUMÁN",
  "DE NUESTRA MESA A LA TUYA",
  "PREPARADOS EN EL DÍA",
  "PARRILLA & PLANCHA",
  "ENVÍOS REFRIGERADOS",
];

export function KineticMarquee() {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 300,
  });
  const velocityFactor = useTransform(smoothVelocity, [-1500, 0, 1500], [-2, 0, 2], {
    clamp: true,
  });

  const directionRef = useRef(1);

  useAnimationFrame((_, delta) => {
    const dt = Math.min(delta, 50) / 1000;
    const v = velocityFactor.get();
    if (v < -0.15) directionRef.current = -1;
    else if (v > 0.15) directionRef.current = 1;

    // Smooth, slow editorial pace (~2.2% per second + gentle scroll boost)
    const speed = -2.2 * directionRef.current - v * 1.4;
    let next = baseX.get() + speed * dt;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const x = useTransform(baseX, (v) => `${v}%`);

  return (
    <div className="overflow-hidden border-y border-[#37342d] bg-[#171715] py-3.5 text-[#D1B17C] select-none">
      <motion.div
        style={{ x }}
        className="flex w-max items-center gap-10 whitespace-nowrap will-change-transform"
      >
        {[...ITEMS, ...ITEMS, ...ITEMS, ...ITEMS].map((text, idx) => (
          <span
            key={idx}
            className="flex items-center gap-10 text-[11px] font-medium tracking-[0.26em]"
          >
            <span>{text}</span>
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D1B17C]/60" />
          </span>
        ))}
      </motion.div>
    </div>
  );
}
