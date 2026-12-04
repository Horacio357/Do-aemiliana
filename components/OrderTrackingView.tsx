"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Truck,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { OrderItem, OrderTracking } from "@/lib/types";
import { LiveMap } from "./LiveMap";

interface OrderTrackingPayload {
  id: string;
  createdAt: string;
  customerName: string;
  deliveryMode: "retiro" | "envio";
  address?: string;
  items: OrderItem[];
  total: number;
  status: "pendiente" | "preparando" | "en_camino" | "entregado";
  tracking: OrderTracking;
  storeCoords: { lat: number; lng: number };
}

const STEPS = [
  { key: "pendiente", label: "Recibido", icon: Package },
  { key: "preparando", label: "Preparando", icon: Clock },
  { key: "en_camino", label: "En camino", icon: Truck },
  { key: "entregado", label: "Entregado", icon: CheckCircle2 },
] as const;

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

export function OrderTrackingView({
  initialData,
}: {
  initialData: OrderTrackingPayload;
}) {
  const [data, setData] = useState<OrderTrackingPayload>(initialData);

  useEffect(() => {
    if (data.status === "entregado") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/orders/track?id=${encodeURIComponent(data.id)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const next = (await res.json()) as OrderTrackingPayload;
          setData(next);
        }
      } catch {
        // ignore transient polling error
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [data.id, data.status]);

  const currentStepIdx = STEPS.findIndex((s) => s.key === data.status);

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#171715]">
      <header className="border-b border-[#37342d] bg-[#171715] px-5 py-4 text-[#F6F1E8] md:px-14">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-[#D1B17C] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a la tienda
          </Link>
          <span className="font-editorial text-2xl">Doña Emiliana</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 md:px-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD5C8] pb-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
              SEGUIMIENTO EN VIVO · {data.id}
            </p>
            <h1 className="font-editorial mt-2 text-4xl md:text-5xl">
              Hola, {data.customerName}
            </h1>
            {data.address && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-[#686358]">
                <MapPin className="h-4 w-4 text-[#8b704c]" />
                {data.address}
              </p>
            )}
          </div>

          {data.status === "en_camino" && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="border border-[#D1B17C] bg-[#171715] px-5 py-3 text-[#F6F1E8]"
            >
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D1B17C]">
                Tiempo estimado
              </p>
              <p className="font-editorial text-3xl">
                {data.tracking.etaMinutes
                  ? `~${data.tracking.etaMinutes} min`
                  : "En camino"}
              </p>
            </motion.div>
          )}
        </div>

        {/* Status Timeline */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((step, idx) => {
            const reached = idx <= currentStepIdx;
            const active = idx === currentStepIdx;
            return (
              <div
                key={step.key}
                className={`border p-4 transition ${
                  active
                    ? "border-[#171715] bg-[#171715] text-[#F6F1E8]"
                    : reached
                    ? "border-[#8b704c] bg-[#eae2d4] text-[#171715]"
                    : "border-[#DDD5C8] bg-[#fffdfa] text-[#686358]"
                }`}
              >
                <step.icon
                  className={`mb-2 h-5 w-5 ${
                    active ? "text-[#D1B17C]" : ""
                  }`}
                />
                <p className="text-xs font-semibold uppercase tracking-wider">
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Live Map */}
        {data.deliveryMode === "envio" ? (
          <div className="space-y-2">
            <LiveMap
              storeCoords={data.storeCoords}
              driverCoords={
                typeof data.tracking.lat === "number" &&
                typeof data.tracking.lng === "number"
                  ? { lat: data.tracking.lat, lng: data.tracking.lng }
                  : undefined
              }
              destCoords={
                typeof data.tracking.destLat === "number" &&
                typeof data.tracking.destLng === "number"
                  ? { lat: data.tracking.destLat, lng: data.tracking.destLng }
                  : undefined
              }
              isActive={Boolean(data.tracking.active)}
            />
            {data.tracking.updatedAt && (
              <p className="text-right text-xs text-[#686358]">
                Última actualización GPS:{" "}
                {new Date(data.tracking.updatedAt).toLocaleTimeString("es-AR")}
              </p>
            )}
          </div>
        ) : (
          <div className="border border-[#DDD5C8] bg-[#fffdfa] p-6 text-sm text-[#686358]">
            Modalidad elegida: <strong className="text-[#171715]">Retiro en local</strong>. Te avisamos apenas esté listo en mostrador.
          </div>
        )}

        {/* Order Summary */}
        <div className="border border-[#DDD5C8] bg-[#fffdfa] p-6">
          <h2 className="font-editorial mb-4 text-2xl">Detalle de tu pedido</h2>
          <div className="space-y-2 text-sm">
            {data.items.map((item) => (
              <div key={item.productId} className="flex justify-between">
                <span>
                  {item.name} × {item.qty} {item.unit}
                </span>
                <span className="font-medium">
                  {money(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#DDD5C8] pt-3 text-base font-semibold">
              <span>Total estimado</span>
              <span>{money(data.total)}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
