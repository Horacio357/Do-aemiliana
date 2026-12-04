"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  MessageCircle,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { Order, Product } from "@/lib/types";

export interface CartItem {
  id: string;
  qty: number;
  prepNote?: string;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  whatsappNumber: string;
  onChangeQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onClearCart: () => void;
  onScrollToCatalog: () => void;
}

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

const weightFmt = (n: number) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(n);

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  whatsappNumber,
  onChangeQty,
  onRemove,
  onClearCart,
  onScrollToCatalog,
}: CartDrawerProps) {
  const [deliveryMode, setDeliveryMode] = useState<"retiro" | "envio">("retiro");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const detailedItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.id);
      if (!product) return null;
      const unit = product.unit || (product.combo ? "combo" : "kg");
      return { ...item, product, unit };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const total = detailedItems.reduce(
    (sum, item) => sum + item.product.price * item.qty,
    0
  );

  const formatQty = (qty: number, unit: string) =>
    `${weightFmt(qty)} ${unit}${unit !== "kg" && qty !== 1 ? "s" : ""}`;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!customerName.trim()) {
      setError("Por favor ingresá tu nombre para armar el pedido.");
      return;
    }
    if (deliveryMode === "envio" && !address.trim()) {
      setError("Ingresá la dirección de entrega en Yerba Buena / alrededores.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryMode,
          address,
          notes,
          destLat: destCoords?.lat,
          destLng: destCoords?.lng,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No pudimos registrar el pedido.");
      } else {
        setCompletedOrder(data.order);
        onClearCart();
      }
    } catch {
      setError("Error de conexión al enviar el pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsappUrl = (order: Order) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const trackingUrl = origin ? `${origin}/pedido/${order.id}` : "";
    const lines = [
      `Hola *Doña Emiliana*! Hice este pedido (${order.id}):`,
      ...order.items.map(
        (i) =>
          `• ${i.name} — ${formatQty(i.qty, i.unit)} (${money(i.unitPrice * i.qty)})`
      ),
      `*Total estimado:* ${money(order.total)}`,
      `*Modalidad:* ${
        order.deliveryMode === "retiro"
          ? "Retiro en local"
          : `Envío a: ${order.address}`
      }`,
      order.notes ? `*Notas:* ${order.notes}` : "",
      `*Nombre:* ${order.customerName}`,
      trackingUrl ? `*Seguimiento en vivo:* ${trackingUrl}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const cleanPhone = whatsappNumber.replace(/\D/g, "") || "5493810000000";
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines)}`;
  };

  const handleClose = () => {
    setCompletedOrder(null);
    setError("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#171715]/60 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-[500px] flex-col bg-[#F6F1E8] text-[#171715] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#DDD5C8] px-7 py-6">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7f6848]">
                  TU MESA EMPIEZA ACÁ
                </p>
                <h2 className="font-editorial mt-1 text-4xl font-medium">
                  Mi pedido
                </h2>
              </div>
              <button
                onClick={handleClose}
                aria-label="Cerrar mi pedido"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DDD5C8] transition hover:bg-[#171715] hover:text-[#F6F1E8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-7 py-6">
              {completedOrder ? (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-6"
                >
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#8b704c] text-[#8b704c]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <p className="text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
                    PEDIDO REGISTRADO · {completedOrder.id}
                  </p>
                  <h3 className="font-editorial mt-2 text-4xl">
                    ¡Gracias, {completedOrder.customerName}!
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#686358]">
                    Recibimos tu pedido. En mostrador confirmaremos el peso exacto
                    y la disponibilidad antes de coordinar el pago.
                  </p>

                  <div className="my-6 space-y-2 border-y border-[#DDD5C8] py-4 text-sm">
                    {completedOrder.items.map((item) => (
                      <div key={item.productId} className="flex justify-between">
                        <span>
                          {item.name} · {formatQty(item.qty, item.unit)}
                        </span>
                        <span className="font-medium">
                          {money(item.unitPrice * item.qty)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 text-base font-semibold">
                      <span>Total estimado</span>
                      <span>{money(completedOrder.total)}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Link
                      href={`/pedido/${completedOrder.id}`}
                      onClick={handleClose}
                      className="flex w-full items-center justify-center gap-2 bg-[#8b704c] px-6 py-4 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#6f5c3e]"
                    >
                      <MapPin className="h-4 w-4" />
                      Seguir mi pedido en vivo
                    </Link>
                    <a
                      href={buildWhatsappUrl(completedOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 bg-[#171715] px-6 py-4 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
                    >
                      <MessageCircle className="h-4 w-4 text-[#D1B17C]" />
                      Enviar detalle por WhatsApp
                    </a>
                    <button
                      onClick={handleClose}
                      className="w-full border border-[#171715] px-6 py-3.5 text-sm font-medium transition hover:bg-[#171715] hover:text-[#F6F1E8]"
                    >
                      Seguir explorando
                    </button>
                  </div>
                </motion.div>
              ) : detailedItems.length === 0 ? (
                <div className="py-16 text-center">
                  <h3 className="font-editorial text-4xl">
                    Tu mesa está por armarse.
                  </h3>
                  <p className="mt-4 text-sm text-[#686358]">
                    Elegí tus cortes preferidos para empezar.
                  </p>
                  <button
                    onClick={() => {
                      handleClose();
                      onScrollToCatalog();
                    }}
                    className="mt-7 bg-[#171715] px-7 py-3.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
                  >
                    Explorá nuestros productos
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitOrder} className="space-y-6">
                  <div className="divide-y divide-[#DDD5C8]">
                    <AnimatePresence initial={false}>
                      {detailedItems.map(({ product, qty, unit, prepNote }) => (
                        <motion.div
                          key={product.id}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex gap-4 py-4"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-22 w-20 shrink-0 object-cover"
                          />
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-editorial text-2xl leading-tight">
                                {product.name}
                              </h3>
                              <button
                                type="button"
                                onClick={() => onRemove(product.id)}
                                aria-label={`Quitar ${product.name}`}
                                className="text-[#686358] transition hover:text-[#171715]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <p className="mt-0.5 text-xs text-[#686358]">
                              {money(product.price)} / {unit}
                            </p>
                            {prepNote && (
                              <p className="mt-1 inline-block bg-[#eae2d4] px-2 py-0.5 text-[11px] font-medium text-[#6f5c3e]">
                                {prepNote}
                              </p>
                            )}
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center border border-[#c9c0b2]">
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(product.id, -1)}
                                  className="flex h-8 w-8 items-center justify-center transition hover:bg-[#eae1d2]"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-14 text-center text-xs font-medium">
                                  {formatQty(qty, unit)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(product.id, 1)}
                                  className="flex h-8 w-8 items-center justify-center transition hover:bg-[#eae1d2]"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <span className="text-sm font-semibold">
                                {money(product.price * qty)}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  <fieldset className="pt-2">
                    <legend className="mb-3 text-sm font-medium">
                      ¿Cómo lo preferís?
                    </legend>
                    <div className="grid grid-cols-2 gap-3">
                      <label
                        className={`cursor-pointer border p-3 text-center text-xs font-medium transition ${
                          deliveryMode === "retiro"
                            ? "border-[#171715] bg-[#eae1d2]"
                            : "border-[#DDD5C8]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="delivery"
                          value="retiro"
                          checked={deliveryMode === "retiro"}
                          onChange={() => setDeliveryMode("retiro")}
                          className="sr-only"
                        />
                        Retiro en local
                      </label>
                      <label
                        className={`cursor-pointer border p-3 text-center text-xs font-medium transition ${
                          deliveryMode === "envio"
                            ? "border-[#171715] bg-[#eae1d2]"
                            : "border-[#DDD5C8]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="delivery"
                          value="envio"
                          checked={deliveryMode === "envio"}
                          onChange={() => setDeliveryMode("envio")}
                          className="sr-only"
                        />
                        Envío a domicilio
                      </label>
                    </div>
                  </fieldset>

                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Tu nombre y apellido *"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full border border-[#c9c0b2] bg-[#fffdfa] px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                    />
                    <input
                      type="tel"
                      placeholder="WhatsApp / Teléfono"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full border border-[#c9c0b2] bg-[#fffdfa] px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                    />
                    {deliveryMode === "envio" && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Dirección de entrega (Yerba Buena / alrededores) *"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="w-full border border-[#c9c0b2] bg-[#fffdfa] px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!("geolocation" in navigator)) return;
                            navigator.geolocation.getCurrentPosition((pos) => {
                              setDestCoords({
                                lat: pos.coords.latitude,
                                lng: pos.coords.longitude,
                              });
                            });
                          }}
                          className="flex items-center gap-1.5 text-xs text-[#8b704c] hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          {destCoords
                            ? "Ubicación GPS guardada para calcular ETA ✓"
                            : "Compartir mi ubicación GPS (para tiempo de llegada)"}
                        </button>
                      </div>
                    )}
                    <textarea
                      rows={2}
                      placeholder="Notas para el carnicero (ej. grosor del bife, horario)"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full border border-[#c9c0b2] bg-[#fffdfa] px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                    />
                  </div>

                  {error && (
                    <p className="bg-red-900/10 px-3 py-2 text-xs text-red-800">
                      {error}
                    </p>
                  )}

                  <div className="border-t border-[#DDD5C8] pt-4">
                    <div className="flex justify-between text-sm text-[#686358]">
                      <span>Productos</span>
                      <span>{money(total)}</span>
                    </div>
                    {deliveryMode === "envio" && (
                      <div className="mt-1 flex justify-between text-sm text-[#686358]">
                        <span>Envío</span>
                        <span>A confirmar</span>
                      </div>
                    )}
                    <div className="mt-3 flex justify-between text-lg font-semibold">
                      <span>Total estimado</span>
                      <span>{money(total)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#171715] px-6 py-4 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e] disabled:opacity-60"
                  >
                    {submitting ? "Registrando pedido..." : "Confirmar pedido"}
                  </button>
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
