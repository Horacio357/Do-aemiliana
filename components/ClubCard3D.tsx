"use client";

import { useMotionValue, useSpring, useTransform, motion } from "framer-motion";
import React, { useEffect, useState } from "react";

interface ClubCard3DProps {
  memberName: string;
  logoUrl?: string;
}

export function ClubCard3D({ memberName, logoUrl }: ClubCard3DProps) {
  const [mounted, setMounted] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const mouseXSpring = useSpring(x, { stiffness: 180, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 180, damping: 20 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["10deg", "-10deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-12deg", "12deg"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    x.set(mouseX / width - 0.5);
    y.set(mouseY / height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div
      className="perspective-[1000px] py-4"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        style={mounted ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        initial={{ rotate: -2 }}
        whileHover={{ rotate: 0, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 220, damping: 20 }}
        className="relative mx-auto w-full max-w-[490px] overflow-hidden rounded-2xl border border-[#bfa16f]/80 bg-gradient-to-br from-[#25241f] via-[#141412] to-[#2a261d] p-7 text-[#D1B17C] shadow-[0_25px_55px_rgba(23,23,21,0.28)]"
      >
        <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#D1B17C]/25" />

        <div className="relative z-10 flex items-center justify-between text-xs tracking-[0.22em]">
          <span className="text-base font-medium tracking-[0.3em]">CLUB</span>
          <span>DOÑA EMILIANA</span>
        </div>

        <div className="relative z-10 my-5 flex justify-center">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Doña Emiliana"
              className="h-28 w-auto object-contain mix-blend-lighten"
            />
          ) : (
            <div className="my-4 text-center">
              <p className="font-editorial text-4xl tracking-tight text-[#F6F1E8]">
                Doña Emiliana
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.32em] text-[#D1B17C]/80">
                Carnicería Artesanal
              </p>
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-end justify-between gap-4">
          <div>
            <small className="block text-[10px] tracking-[0.18em] text-[#bcad94]">
              ESTA MESA TAMBIÉN ES TUYA
            </small>
            <p className="font-editorial mt-1 text-2xl text-[#e9d2ac]">
              {memberName || "Tu nombre acá"}
            </p>
          </div>
          <span className="font-editorial flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#aa8d5f]/60 text-lg">
            DE
          </span>
        </div>

        <p className="relative z-10 mt-5 text-[10px] tracking-[0.12em] text-[#b6a78e]/80">
          TARJETA DE SOCIO · YERBA BUENA, TUCUMÁN
        </p>
      </motion.div>
    </div>
  );
}
