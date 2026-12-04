"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";

interface ParallaxShowcaseProps {
  onSelectCategory: (category: string) => void;
}

export function ParallaxShowcase({ onSelectCategory }: ParallaxShowcaseProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      setIsMobile(window.matchMedia("(max-width: 767px)").matches);
    });
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Contrasting scroll-driven transforms for connected parallax depth
  const yLeft = useTransform(scrollYProgress, [0, 1], [40, -50]);
  const xLeft = useTransform(scrollYProgress, [0, 1], [-12, 10]);

  const yCenter = useTransform(scrollYProgress, [0, 1], [-25, 35]);
  const scaleCenter = useTransform(scrollYProgress, [0, 0.5, 1], [0.97, 1.03, 0.98]);

  const yRight = useTransform(scrollYProgress, [0, 1], [55, -60]);
  const xRight = useTransform(scrollYProgress, [0, 1], [12, -10]);

  const lineProgress = useTransform(scrollYProgress, [0.1, 0.85], [0, 1]);

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden border-y border-[#DDD5C8] bg-[#171715] py-14 text-[#F6F1E8] md:py-20 lg:py-28"
    >
      {/* Subtle ambient background glow (hidden on mobile for 60fps scroll) */}
      <div className="pointer-events-none absolute inset-0 hidden opacity-30 md:block">
        <div className="absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-[#8b704c]/30 blur-[110px]" />
        <div className="absolute -right-24 bottom-1/4 h-80 w-80 rounded-full bg-[#D1B17C]/20 blur-[110px]" />
      </div>

      <div className="relative mx-auto max-w-[1320px] px-5 md:px-14">
        <div className="mb-10 flex flex-col justify-between gap-4 md:mb-14 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-[0.22em] text-[#D1B17C]">
              EL ARTE DEL CORTE
            </p>
            <h2 className="font-editorial text-4xl leading-none tracking-tight md:text-6xl">
              Del mostrador{" "}
              <em className="font-medium italic text-[#D1B17C]">a las brasas.</em>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#bdb5a8]">
            Deslizá y descubrí cómo cada corte se conecta con tu próxima mesa.
          </p>
        </div>

        {/* Connecting golden thread driven by scroll */}
        <div className="relative">
          <div className="pointer-events-none absolute left-0 right-0 top-1/2 hidden -translate-y-1/2 lg:block">
            <div className="h-px w-full bg-[#37342d]" />
            <motion.div
              style={mounted ? { scaleX: lineProgress, transformOrigin: "left" } : undefined}
              className="h-px w-full bg-gradient-to-r from-[#D1B17C]/30 via-[#D1B17C] to-[#D1B17C]/30"
            />
          </div>

          <div className="relative z-10 grid grid-cols-1 items-center gap-8 md:grid-cols-3 md:gap-6 lg:gap-10">
            {/* Card 1 - Left */}
            <motion.button
              type="button"
              style={mounted ? (isMobile ? { y: yLeft } : { y: yLeft, x: xLeft }) : undefined}
              onClick={() => onSelectCategory("Vacunos")}
              className="group relative touch-manipulation text-left will-change-transform"
            >
              <div className="relative overflow-hidden border border-[#3a362e] bg-[#0f0f0d] p-2.5 shadow-[0_25px_50px_rgba(0,0,0,0.55)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src="/images/asado.jpg"
                    alt="Asado de tira a las brasas"
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/80 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 border border-[#D1B17C]/40 bg-[#171715]/80 px-3 py-1 text-[10px] tracking-[0.2em] text-[#F6F1E8] md:backdrop-blur-md">
                    01 · PARRILLA
                  </span>
                </div>
              </div>
              <p className="font-editorial mt-3 text-2xl text-[#e9d2ac] transition group-hover:text-[#D1B17C]">
                Asado & Brasas
              </p>
            </motion.button>

            {/* Card 2 - Center */}
            <motion.button
              type="button"
              style={mounted ? (isMobile ? { y: yCenter } : { y: yCenter, scale: scaleCenter }) : undefined}
              onClick={() => onSelectCategory("Vacunos")}
              className="group relative touch-manipulation text-left will-change-transform"
            >
              <div className="relative overflow-hidden border border-[#D1B17C]/40 bg-[#0f0f0d] p-2.5 shadow-[0_30px_60px_rgba(0,0,0,0.65)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src="/images/bife.jpg"
                    alt="Bife de chorizo seleccionado"
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/80 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 border border-[#D1B17C]/40 bg-[#171715]/80 px-3 py-1 text-[10px] tracking-[0.2em] text-[#F6F1E8] md:backdrop-blur-md">
                    02 · SELECCIÓN
                  </span>
                </div>
              </div>
              <p className="font-editorial mt-3 text-2xl text-[#e9d2ac] transition group-hover:text-[#D1B17C]">
                Cortes Premium
              </p>
            </motion.button>

            {/* Card 3 - Right */}
            <motion.button
              type="button"
              style={mounted ? (isMobile ? { y: yRight } : { y: yRight, x: xRight }) : undefined}
              onClick={() => onSelectCategory("Embutidos y achuras")}
              className="group relative touch-manipulation text-left will-change-transform"
            >
              <div className="relative overflow-hidden border border-[#3a362e] bg-[#0f0f0d] p-2.5 shadow-[0_25px_50px_rgba(0,0,0,0.55)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src="/images/chorizo.jpg"
                    alt="Chorizos y embutidos artesanales"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/80 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 border border-[#D1B17C]/40 bg-[#171715]/70 px-3 py-1 text-[10px] tracking-[0.2em] text-[#F6F1E8] backdrop-blur-md">
                    03 · TRADICIÓN
                  </span>
                </div>
              </div>
              <p className="font-editorial mt-3 text-2xl text-[#e9d2ac] transition group-hover:text-[#D1B17C]">
                Achuras & Embutidos
              </p>
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
