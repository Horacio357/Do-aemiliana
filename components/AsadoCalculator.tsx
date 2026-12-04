"use client";

import { motion } from "framer-motion";
import { Flame, Plus, Users, Check } from "lucide-react";
import React, { useMemo, useState } from "react";
import { Product } from "@/lib/types";

interface AsadoCalculatorProps {
  products: Product[];
  onAddCombo: (items: Array<{ product: Product; qty: number }>) => void;
}

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

export function AsadoCalculator({
  products,
  onAddCombo,
}: AsadoCalculatorProps) {
  const [adults, setAdults] = useState(4);
  const [kids, setKids] = useState(2);
  const [appetite, setAppetite] = useState<"normal" | "generoso">("normal");
  const [includeAchuras, setIncludeAchuras] = useState(true);
  const [added, setAdded] = useState(false);

  const recommendation = useMemo(() => {
    const factor = appetite === "generoso" ? 1.25 : 1;
    // ~450g per adult, ~250g per kid (rounded to 0.5 kg steps)
    const rawMeatKg = (adults * 0.45 + kids * 0.25) * factor;
    const totalMeatKg = Math.max(1, Math.round(rawMeatKg * 2) / 2);

    const asadoProduct =
      products.find((p) => p.id === "asado" && p.inStock) ||
      products.find((p) => p.category === "Vacunos" && p.inStock);
    const bifeProduct =
      products.find((p) => p.id === "bife" && p.inStock) || asadoProduct;
    const chorizoProduct = products.find(
      (p) => p.id === "chorizo" && p.inStock
    );
    const morcillaProduct = products.find(
      (p) => p.id === "morcilla-atada" && p.inStock
    );

    const items: Array<{ product: Product; qty: number }> = [];

    if (asadoProduct && bifeProduct && asadoProduct.id !== bifeProduct.id && totalMeatKg >= 2) {
      const asadoKg = Math.round((totalMeatKg * 0.65) * 2) / 2;
      const bifeKg = Math.max(0.5, Math.round((totalMeatKg - asadoKg) * 2) / 2);
      items.push({ product: asadoProduct, qty: asadoKg });
      items.push({ product: bifeProduct, qty: bifeKg });
    } else if (asadoProduct) {
      items.push({ product: asadoProduct, qty: totalMeatKg });
    }

    if (includeAchuras) {
      const achuraKg = Math.max(
        0.5,
        Math.round((adults + kids * 0.5) * 0.12 * 2) / 2
      );
      if (chorizoProduct) items.push({ product: chorizoProduct, qty: achuraKg });
      if (morcillaProduct) items.push({ product: morcillaProduct, qty: 0.5 });
    }

    const totalPrice = items.reduce(
      (sum, item) => sum + item.product.price * item.qty,
      0
    );

    return { items, totalMeatKg, totalPrice };
  }, [adults, kids, appetite, includeAchuras, products]);

  const handleAdd = () => {
    if (!recommendation.items.length) return;
    onAddCombo(recommendation.items);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <section className="mx-auto max-w-[1320px] px-5 py-12 md:px-14">
      <div className="relative overflow-hidden border border-[#DDD5C8] bg-[#eae2d4] p-6 md:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#80633d]">
              <Flame className="h-4 w-4 text-[#8b704c]" />
              CALCULADORA DE ASADO
            </p>
            <h2 className="font-editorial text-4xl leading-tight md:text-5xl">
              ¿Cuántos prenden{" "}
              <em className="font-medium italic text-[#866640]">el fuego?</em>
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#625b50]">
              Mové los controles y calculamos los kilos ideales para que no
              falte ni sobre en la parrilla.
            </p>

            <div className="mt-7 space-y-5">
              <div>
                <div className="mb-2 flex justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#8b704c]" /> Adultos
                  </span>
                  <span className="font-editorial text-2xl">{adults}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#171715]"
                />
              </div>

              <div>
                <div className="mb-2 flex justify-between text-sm font-medium">
                  <span>Chicos</span>
                  <span className="font-editorial text-2xl">{kids}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  value={kids}
                  onChange={(e) => setKids(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#171715]"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setAppetite((a) => (a === "normal" ? "generoso" : "normal"))
                  }
                  className={`border px-4 py-2 text-xs font-medium transition ${
                    appetite === "generoso"
                      ? "border-[#171715] bg-[#171715] text-[#F6F1E8]"
                      : "border-[#c9c0b2] bg-[#F6F1E8]"
                  }`}
                >
                  {appetite === "generoso"
                    ? "Apetito: Buen comer (+25%)"
                    : "Apetito: Normal"}
                </button>

                <button
                  type="button"
                  onClick={() => setIncludeAchuras((v) => !v)}
                  className={`border px-4 py-2 text-xs font-medium transition ${
                    includeAchuras
                      ? "border-[#171715] bg-[#171715] text-[#F6F1E8]"
                      : "border-[#c9c0b2] bg-[#F6F1E8]"
                  }`}
                >
                  {includeAchuras
                    ? "✓ Con chorizo y morcilla"
                    : "+ Sumar chorizo y morcilla"}
                </button>
              </div>
            </div>
          </div>

          {/* Live Summary Card */}
          <motion.div
            layout
            className="border border-[#3a362e] bg-[#171715] p-6 text-[#F6F1E8] shadow-xl md:p-8"
          >
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#D1B17C]">
              Sugerencia Doña Emiliana
            </p>
            <div className="mt-4 space-y-2.5 border-b border-[#37342d] pb-5 text-sm">
              {recommendation.items.map(({ product, qty }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between"
                >
                  <span>
                    {product.name} ·{" "}
                    <strong className="text-[#D1B17C]">{qty} kg</strong>
                  </span>
                  <span className="text-[#bdb5a8]">
                    {money(product.price * qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-wider text-[#bdb5a8]">
                Total estimado
              </span>
              <span className="font-editorial text-4xl text-[#D1B17C]">
                {money(recommendation.totalPrice)}
              </span>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleAdd}
              className="mt-6 flex w-full items-center justify-center gap-2 bg-[#D1B17C] py-3.5 text-sm font-semibold text-[#171715] transition hover:bg-[#e1c696]"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" /> Asado agregado al pedido
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> Agregar todo al pedido
                </>
              )}
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
