"use client";

import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect, useState } from "react";

interface BrandPreloaderProps {
  brandName: string;
  logoUrl?: string;
}

export function BrandPreloader({ brandName, logoUrl }: BrandPreloaderProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("emiliana-preloader-seen")) {
        return;
      }
      sessionStorage.setItem("emiliana-preloader-seen", "1");
    } catch {
      // ignore storage errors
    }

    queueMicrotask(() => setVisible(true));
    const timer = setTimeout(() => setVisible(false), 1250);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#171715] px-6 text-[#F6F1E8]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center text-center"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={brandName}
                className="h-32 w-auto object-contain mix-blend-lighten md:h-40"
              />
            ) : (
              <p className="font-editorial text-5xl text-[#D1B17C]">
                {brandName}
              </p>
            )}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mt-5 h-px w-44 origin-center bg-gradient-to-r from-transparent via-[#D1B17C] to-transparent"
            />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="mt-3 text-[11px] uppercase tracking-[0.3em] text-[#D1B17C]/80"
            >
              Yerba Buena · Tucumán
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
