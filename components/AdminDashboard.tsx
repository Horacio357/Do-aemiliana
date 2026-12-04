"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  LogOut,
  Package,
  Percent,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  Type,
  Lock,
  Upload,
  Radio,
  AlertTriangle,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { CategoryName, Order, Product, SiteContent } from "@/lib/types";
import { FleetMap } from "./FleetMap";

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialContent: SiteContent;
  initialProducts: Product[];
  initialOrders: Order[];
}

const CATEGORIES: CategoryName[] = [
  "Vacunos",
  "Aves",
  "Cerdo",
  "Preparados",
  "Embutidos y achuras",
  "Combos",
];

const IMAGE_OPTIONS = [
  { label: "Bife / Vacuno", value: "/images/bife.jpg" },
  { label: "Asado / Parrilla", value: "/images/asado.jpg" },
  { label: "Pollo", value: "/images/pollo.jpg" },
  { label: "Cerdo", value: "/images/cerdo.jpg" },
  { label: "Milanesas", value: "/images/milanesas.jpg" },
  { label: "Hamburguesas", value: "/images/hamburguesas.jpg" },
  { label: "Chorizo / Embutidos", value: "/images/chorizo.jpg" },
  { label: "Combos", value: "/images/combos.jpg" },
];

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

export function AdminDashboard({
  initialAuthenticated,
  initialContent,
  initialProducts,
  initialOrders,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<
    "products" | "texts" | "orders" | "live"
  >("products");

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialProducts.map((p) => [p.id, p.price]))
  );
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [orders, setOrders] = useState<Order[]>(initialOrders);

  useEffect(() => {
    if (!authenticated || (activeTab !== "live" && activeTab !== "orders")) {
      return;
    }
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.orders)) setOrders(data.orders);
        }
      } catch {
        // ignore transient polling errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [authenticated, activeTab]);

  const [bulkPercent, setBulkPercent] = useState<string>("5");
  const [bulkCategory, setBulkCategory] = useState<string>("Todos");
  const [newProductOpen, setNewProductOpen] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: "",
    category: "Vacunos",
    price: 12000,
    image: "/images/bife.jpg",
    tag: "Selección del día",
    description: "",
    unit: "kg",
    defaultWeight: 1,
    inStock: true,
    featured: false,
  });

  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setAuthError("Contraseña incorrecta. Probá con emiliana2026.");
      return;
    }
    setAuthenticated(true);
    const storeRes = await fetch("/api/store");
    if (storeRes.ok) {
      const data = await storeRes.json();
      setContent(data.content);
      setProducts(data.products);
      setOrders(data.orders || []);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthenticated(false);
    setPassword("");
  };

  const updateSingleProduct = async (
    id: string,
    patch: Partial<Product>,
    msg = "Producto actualizado"
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: { id, ...patch } }),
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products);
        notify(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBulkPriceAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(bulkPercent);
    if (!Number.isFinite(pct) || pct === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bulkPercentage: pct,
          bulkCategory,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products);
        setPriceDrafts(
          Object.fromEntries(data.products.map((p: Product) => [p.id, p.price]))
        );
        notify(
          `Precios actualizados (${pct > 0 ? "+" : ""}${pct}% en ${bulkCategory})`
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name?.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products);
        setPriceDrafts((prev) => ({
          ...prev,
          [data.product.id]: data.product.price,
        }));
        setNewProductOpen(false);
        setNewProduct({
          name: "",
          category: "Vacunos",
          price: 12000,
          image: "/images/bife.jpg",
          tag: "Selección del día",
          description: "",
          unit: "kg",
          defaultWeight: 1,
          inStock: true,
          featured: false,
        });
        notify("Nuevo producto agregado al catálogo");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar "${name}" del catálogo?`)) return;
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products);
      notify("Producto eliminado");
    }
  };

  const handleSaveContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/store", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        notify("Textos de la web guardados correctamente");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateOrderStatus = async (
    id: string,
    status: Order["status"]
  ) => {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders);
      notify(`Pedido ${id} marcado como ${status}`);
    }
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#171715] px-4 text-[#F6F1E8]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md border border-[#37342d] bg-[#1f1e1b] p-8 shadow-2xl"
        >
          <div className="mb-6 flex items-center gap-3 text-[#D1B17C]">
            <Lock className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-[0.2em]">
              PANEL DE ADMINISTRACIÓN
            </span>
          </div>
          <h1 className="font-editorial text-4xl">Doña Emiliana</h1>
          <p className="mt-2 text-sm text-[#bdb5a8]">
            Ingresá la contraseña para modificar precios, productos y textos de
            la tienda.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña de administrador"
              className="w-full border border-[#464037] bg-[#171715] px-4 py-3 text-sm text-[#F6F1E8] outline-none focus:border-[#D1B17C]"
              autoFocus
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full bg-[#D1B17C] py-3.5 text-sm font-semibold text-[#171715] transition hover:bg-[#e1c696]"
            >
              Ingresar al panel
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#686358]">
            Clave por defecto: <code className="text-[#D1B17C]">emiliana2026</code>
          </p>

          <div className="mt-6 border-t border-[#37342d] pt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs text-[#bdb5a8] hover:text-[#F6F1E8]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a la tienda
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F1E8] text-[#171715]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#37342d] bg-[#171715] text-[#F6F1E8]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:px-10">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 border border-[#464037] px-3 py-1.5 text-xs text-[#D1B17C] transition hover:border-[#D1B17C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Ver tienda
            </Link>
            <div>
              <h1 className="font-editorial text-2xl leading-none">
                Admin · Doña Emiliana
              </h1>
              <p className="mt-1 text-[11px] text-[#bdb5a8]">
                Los cambios se publican en tiempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs text-[#bdb5a8] hover:text-white"
            >
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 md:px-10">
          {[
            { id: "products", label: "Precios y Productos", icon: Package },
            { id: "texts", label: "Textos de la Web", icon: Type },
            {
              id: "orders",
              label: `Pedidos (${orders.length})`,
              icon: ShoppingBag,
            },
            {
              id: "live",
              label: "En Vivo (GPS)",
              icon: Radio,
            },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const problemCount =
              tab.id === "live"
                ? orders.reduce(
                    (acc, o) =>
                      acc +
                      (o.driverMessages?.filter((m) => m.type === "problema")
                        .length || 0),
                    0
                  )
                : 0;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition sm:text-sm ${
                  active
                    ? "border-[#D1B17C] text-[#D1B17C]"
                    : "border-transparent text-[#bdb5a8] hover:text-white"
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
                {problemCount > 0 && (
                  <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {problemCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 md:px-10">
        {activeTab === "products" && (
          <div className="space-y-8">
            {/* Bulk Price Adjuster + New Product Button */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto]">
              <form
                onSubmit={handleBulkPriceAdjust}
                className="flex flex-wrap items-end gap-3 border border-[#DDD5C8] bg-[#fffdfa] p-5"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#686358]">
                    Categoría
                  </label>
                  <select
                    value={bulkCategory}
                    onChange={(e) => setBulkCategory(e.target.value)}
                    className="border border-[#c9c0b2] bg-white px-3 py-2 text-sm"
                  >
                    <option value="Todos">Todo el catálogo</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#686358]">
                    Ajuste % (ej. 10 o -5)
                  </label>
                  <div className="flex items-center border border-[#c9c0b2] bg-white px-3 py-2">
                    <Percent className="mr-2 h-3.5 w-3.5 text-[#686358]" />
                    <input
                      type="number"
                      step="1"
                      value={bulkPercent}
                      onChange={(e) => setBulkPercent(e.target.value)}
                      className="w-20 text-sm outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#171715] px-5 py-2.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
                >
                  Aplicar ajuste masivo
                </button>
              </form>

              <button
                onClick={() => setNewProductOpen((v) => !v)}
                className="flex items-center justify-center gap-2 bg-[#8b704c] px-6 py-4 text-sm font-medium text-white transition hover:bg-[#6f5c3e]"
              >
                <Plus className="h-4 w-4" /> Nuevo producto
              </button>
            </div>

            {/* New Product Form */}
            <AnimatePresence>
              {newProductOpen && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleCreateProduct}
                  className="overflow-hidden border border-[#8b704c] bg-[#fffdfa] p-6"
                >
                  <h2 className="font-editorial mb-4 text-3xl">
                    Agregar corte o preparado
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="text"
                      required
                      placeholder="Nombre (ej. Entraña)"
                      value={newProduct.name}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, name: e.target.value })
                      }
                      className="border border-[#c9c0b2] px-3 py-2 text-sm"
                    />
                    <select
                      value={newProduct.category}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          category: e.target.value as CategoryName,
                        })
                      }
                      className="border border-[#c9c0b2] bg-white px-3 py-2 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      required
                      placeholder="Precio ARS"
                      value={newProduct.price}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          price: Number(e.target.value),
                        })
                      }
                      className="border border-[#c9c0b2] px-3 py-2 text-sm"
                    />
                    <select
                      value={newProduct.image}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, image: e.target.value })
                      }
                      className="border border-[#c9c0b2] bg-white px-3 py-2 text-sm"
                    >
                      {IMAGE_OPTIONS.map((img) => (
                        <option key={img.value} value={img.value}>
                          Foto: {img.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Descripción corta"
                      value={newProduct.description}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          description: e.target.value,
                        })
                      }
                      className="border border-[#c9c0b2] px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Etiqueta (ej. Para la parrilla)"
                      value={newProduct.tag}
                      onChange={(e) =>
                        setNewProduct({ ...newProduct, tag: e.target.value })
                      }
                      className="border border-[#c9c0b2] px-3 py-2 text-sm"
                    />
                    <select
                      value={newProduct.unit}
                      onChange={(e) =>
                        setNewProduct({
                          ...newProduct,
                          unit: e.target.value as "kg" | "pack" | "combo",
                        })
                      }
                      className="border border-[#c9c0b2] bg-white px-3 py-2 text-sm"
                    >
                      <option value="kg">Por kilo (kg)</option>
                      <option value="pack">Por pack</option>
                      <option value="combo">Por combo</option>
                    </select>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      type="submit"
                      className="bg-[#171715] px-6 py-2.5 text-sm font-medium text-[#F6F1E8]"
                    >
                      Guardar producto
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewProductOpen(false)}
                      className="border border-[#c9c0b2] px-5 py-2.5 text-sm"
                    >
                      Cancelar
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Products Table */}
            <div className="overflow-x-auto border border-[#DDD5C8] bg-[#fffdfa]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DDD5C8] bg-[#eae2d4] text-xs uppercase tracking-wider text-[#686358]">
                  <tr>
                    <th className="px-4 py-3.5">Producto</th>
                    <th className="px-4 py-3.5">Categoría</th>
                    <th className="px-4 py-3.5">Precio (ARS)</th>
                    <th className="px-4 py-3.5">Stock</th>
                    <th className="px-4 py-3.5">Destacado</th>
                    <th className="px-4 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD5C8]">
                  {products.map((p) => {
                    const draft = priceDrafts[p.id] ?? p.price;
                    const changed = draft !== p.price;
                    return (
                      <tr key={p.id} className="hover:bg-[#F6F1E8]/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="h-11 w-14 shrink-0 object-cover"
                            />
                            <div>
                              <p className="font-medium">{p.name}</p>
                              <p className="text-xs text-[#686358]">
                                / {p.unit || "kg"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#686358]">
                          {p.category}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              value={draft}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({
                                  ...prev,
                                  [p.id]: Number(e.target.value),
                                }))
                              }
                              className="w-28 border border-[#c9c0b2] bg-white px-2.5 py-1.5 text-sm font-medium outline-none focus:border-[#171715]"
                            />
                            {changed && (
                              <button
                                onClick={() =>
                                  updateSingleProduct(
                                    p.id,
                                    { price: draft },
                                    `Precio de ${p.name} actualizado`
                                  )
                                }
                                className="flex items-center gap-1 bg-[#171715] px-2.5 py-1.5 text-xs text-[#F6F1E8]"
                              >
                                <Check className="h-3.5 w-3.5" /> Guardar
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() =>
                              updateSingleProduct(
                                p.id,
                                { inStock: !p.inStock },
                                `${p.name}: ${
                                  !p.inStock ? "Disponible" : "Sin stock"
                                }`
                              )
                            }
                            className={`px-2.5 py-1 text-xs font-medium ${
                              p.inStock
                                ? "bg-emerald-900/10 text-emerald-800"
                                : "bg-red-900/10 text-red-800"
                            }`}
                          >
                            {p.inStock ? "En stock" : "Pausado"}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() =>
                              updateSingleProduct(
                                p.id,
                                { featured: !p.featured },
                                `${p.name} actualizado`
                              )
                            }
                            className={`px-2.5 py-1 text-xs ${
                              p.featured
                                ? "bg-[#D1B17C]/30 font-medium text-[#171715]"
                                : "text-[#686358]"
                            }`}
                          >
                            {p.featured ? "★ Destacado" : "Normal"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1.5 text-[#686358] hover:text-red-700"
                            title="Eliminar producto"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "texts" && (
          <form onSubmit={handleSaveContent} className="space-y-8">
            <div className="flex items-center justify-between border-b border-[#DDD5C8] pb-4">
              <div>
                <h2 className="font-editorial text-3xl">
                  Textos de la Web Principal
                </h2>
                <p className="text-sm text-[#686358]">
                  Editá cualquier título, descripción o número de WhatsApp.
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 bg-[#171715] px-6 py-3 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
              >
                <Save className="h-4 w-4 text-[#D1B17C]" />
                {saving ? "Guardando..." : "Guardar todos los textos"}
              </button>
            </div>

            {/* Section: Barra superior y Contacto */}
            <div className="grid grid-cols-1 gap-6 border border-[#DDD5C8] bg-[#fffdfa] p-6 md:grid-cols-2">
              <h3 className="font-editorial text-2xl md:col-span-2">
                Marca, Logo, Barra Superior y WhatsApp
              </h3>

              {/* Logo Upload & Preview */}
              <div className="flex flex-col gap-4 border border-[#DDD5C8] bg-[#F6F1E8]/60 p-4 sm:flex-row sm:items-center md:col-span-2">
                <div className="flex h-24 w-36 shrink-0 items-center justify-center bg-[#171715] p-2">
                  {content.logoUrl ? (
                    <img
                      src={content.logoUrl}
                      alt="Logo actual"
                      className="max-h-20 w-auto object-contain mix-blend-lighten"
                    />
                  ) : (
                    <span className="text-xs text-[#bdb5a8]">Sin logo</span>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <label className="block text-xs font-medium text-[#686358]">
                    Logo de la marca (URL o subir imagen nueva)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={content.logoUrl || ""}
                      onChange={(e) =>
                        setContent({ ...content, logoUrl: e.target.value })
                      }
                      placeholder="/images/logo-dona-emiliana.jpg"
                      className="min-w-[200px] flex-1 border border-[#c9c0b2] bg-white px-3 py-2 text-sm outline-none focus:border-[#171715]"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 bg-[#171715] px-4 py-2 text-xs font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]">
                      <Upload className="h-3.5 w-3.5 text-[#D1B17C]" />
                      Subir archivo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const formData = new FormData();
                          formData.append("file", file);
                          setSaving(true);
                          try {
                            const res = await fetch("/api/upload", {
                              method: "POST",
                              body: formData,
                            });
                            const data = await res.json();
                            if (res.ok && data.url) {
                              setContent((prev) => ({
                                ...prev,
                                logoUrl: data.url,
                              }));
                              notify(
                                "Logo subido. Recordá hacer clic en Guardar todos los textos."
                              );
                            } else {
                              notify(data.error || "Error al subir el logo");
                            }
                          } finally {
                            setSaving(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <Field
                label="Nombre de la marca"
                value={content.brandName}
                onChange={(v) => setContent({ ...content, brandName: v })}
              />
              <Field
                label="Número de WhatsApp (con código de país, ej. 549381...)"
                value={content.whatsappNumber}
                onChange={(v) => setContent({ ...content, whatsappNumber: v })}
              />
              <Field
                label="Anuncio izquierda (ubicación)"
                value={content.announcementLeft}
                onChange={(v) =>
                  setContent({ ...content, announcementLeft: v })
                }
              />
              <Field
                label="Anuncio derecha (aviso)"
                value={content.announcementRight}
                onChange={(v) =>
                  setContent({ ...content, announcementRight: v })
                }
              />
            </div>

            {/* Section: Hero */}
            <div className="grid grid-cols-1 gap-5 border border-[#DDD5C8] bg-[#fffdfa] p-6 md:grid-cols-2">
              <h3 className="font-editorial text-2xl md:col-span-2">
                Portada Principal (Hero)
              </h3>
              <Field
                label="Subtítulo superior (Eyebrow)"
                value={content.heroEyebrow}
                onChange={(v) => setContent({ ...content, heroEyebrow: v })}
              />
              <Field
                label="Texto del botón CTA"
                value={content.heroCta}
                onChange={(v) => setContent({ ...content, heroCta: v })}
              />
              <Field
                label="Título línea 1"
                value={content.heroTitleLine1}
                onChange={(v) => setContent({ ...content, heroTitleLine1: v })}
              />
              <Field
                label="Título línea 2"
                value={content.heroTitleLine2}
                onChange={(v) => setContent({ ...content, heroTitleLine2: v })}
              />
              <Field
                label="Título destacado (cursiva)"
                value={content.heroTitleAccent}
                onChange={(v) => setContent({ ...content, heroTitleAccent: v })}
              />
              <Field
                label="Frase sobre la foto"
                value={content.heroPhotoQuote}
                onChange={(v) => setContent({ ...content, heroPhotoQuote: v })}
              />
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#686358]">
                  Descripción principal
                </label>
                <textarea
                  rows={2}
                  value={content.heroDescription}
                  onChange={(e) =>
                    setContent({ ...content, heroDescription: e.target.value })
                  }
                  className="w-full border border-[#c9c0b2] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                />
              </div>
            </div>

            {/* Section: Catálogo y Club */}
            <div className="grid grid-cols-1 gap-5 border border-[#DDD5C8] bg-[#fffdfa] p-6 md:grid-cols-2">
              <h3 className="font-editorial text-2xl md:col-span-2">
                Catálogo y Club Doña Emiliana
              </h3>
              <Field
                label="Título del Catálogo"
                value={content.catalogTitle}
                onChange={(v) => setContent({ ...content, catalogTitle: v })}
              />
              <Field
                label="Subtítulo del Catálogo"
                value={content.catalogSubtitle}
                onChange={(v) => setContent({ ...content, catalogSubtitle: v })}
              />
              <Field
                label="Nota al pie del Catálogo"
                value={content.catalogNote}
                onChange={(v) => setContent({ ...content, catalogNote: v })}
              />
              <Field
                label="Título del Club"
                value={content.clubTitle}
                onChange={(v) => setContent({ ...content, clubTitle: v })}
              />
            </div>

            {/* Section: Historia y Footer */}
            <div className="grid grid-cols-1 gap-5 border border-[#DDD5C8] bg-[#fffdfa] p-6 md:grid-cols-2">
              <h3 className="font-editorial text-2xl md:col-span-2">
                Nuestra Esencia y Pie de Página
              </h3>
              <Field
                label="Título de historia"
                value={content.storyTitle}
                onChange={(v) => setContent({ ...content, storyTitle: v })}
              />
              <Field
                label="Cierre de historia"
                value={content.storySignoff}
                onChange={(v) => setContent({ ...content, storySignoff: v })}
              />
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[#686358]">
                  Párrafo 1 de historia
                </label>
                <textarea
                  rows={2}
                  value={content.storyParagraph1}
                  onChange={(e) =>
                    setContent({ ...content, storyParagraph1: e.target.value })
                  }
                  className="w-full border border-[#c9c0b2] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
                />
              </div>
              <Field
                label="Ubicación en Footer"
                value={content.footerLocationTitle}
                onChange={(v) =>
                  setContent({ ...content, footerLocationTitle: v })
                }
              />
              <Field
                label="Texto de envíos en Footer"
                value={content.footerLocationText}
                onChange={(v) =>
                  setContent({ ...content, footerLocationText: v })
                }
              />
            </div>
          </form>
        )}

        {activeTab === "orders" && (
          <div className="space-y-4">
            <h2 className="font-editorial text-3xl">Pedidos Recibidos</h2>
            {orders.length === 0 ? (
              <div className="border border-[#DDD5C8] bg-[#fffdfa] p-12 text-center text-sm text-[#686358]">
                Todavía no hay pedidos registrados desde la tienda.
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-[#DDD5C8] bg-[#fffdfa] p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDD5C8] pb-4">
                      <div>
                        <span className="text-xs font-semibold tracking-wider text-[#8b704c]">
                          {order.id} ·{" "}
                          {new Date(order.createdAt).toLocaleString("es-AR")}
                        </span>
                        <h3 className="font-editorial mt-1 text-2xl">
                          {order.customerName}
                        </h3>
                        <p className="text-xs text-[#686358]">
                          {order.customerPhone || "Sin teléfono"} ·{" "}
                          {order.deliveryMode === "retiro"
                            ? "Retiro en local"
                            : `Envío a: ${order.address}`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {order.deliveryMode === "envio" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const url = `${window.location.origin}/reparto/${order.id}?token=${order.driverToken || ""}`;
                                navigator.clipboard?.writeText(url);
                                notify("Link de cadete copiado al portapapeles");
                              }}
                              className="border border-[#171715] bg-[#171715] px-3 py-1.5 text-xs font-medium text-[#D1B17C] transition hover:bg-[#3c372e]"
                            >
                              Copiar link cadete
                            </button>
                            <Link
                              href={`/pedido/${order.id}`}
                              target="_blank"
                              className="border border-[#c9c0b2] px-3 py-1.5 text-xs font-medium transition hover:border-[#171715]"
                            >
                              Ver mapa cliente
                            </Link>
                          </>
                        )}
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(
                              order.id,
                              e.target.value as Order["status"]
                            )
                          }
                          className="border border-[#c9c0b2] bg-white px-3 py-1.5 text-xs font-medium"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="preparando">Preparando</option>
                          <option value="en_camino">En camino</option>
                          <option value="entregado">Entregado</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-4 space-y-1 text-sm">
                      {order.items.map((item) => (
                        <div
                          key={item.productId}
                          className="flex justify-between"
                        >
                          <span>
                            {item.name} × {item.qty} {item.unit}
                          </span>
                          <span>{money(item.unitPrice * item.qty)}</span>
                        </div>
                      ))}
                      {order.notes && (
                        <p className="pt-2 text-xs italic text-[#686358]">
                          Nota: {order.notes}
                        </p>
                      )}
                      <div className="flex justify-between border-t border-[#DDD5C8] pt-2 font-semibold">
                        <span>Total estimado</span>
                        <span>{money(order.total)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "live" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-3xl">
                  Monitor de Envíos en Vivo
                </h2>
                <p className="text-sm text-[#686358]">
                  Ubicación de cada cadete y alertas reportadas durante la
                  entrega (actualización automática cada 5s).
                </p>
              </div>
              <span className="inline-flex items-center gap-2 border border-emerald-700/30 bg-emerald-900/10 px-3 py-1.5 text-xs font-medium text-emerald-800">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                En vivo
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
              {/* Multi-order Fleet Map */}
              <div className="space-y-2">
                <FleetMap
                  storeCoords={{
                    lat: content.storeLat ?? -26.8167,
                    lng: content.storeLng ?? -65.3167,
                  }}
                  orders={orders}
                />
                <div className="flex flex-wrap gap-4 text-xs text-[#686358]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#15803d]" />{" "}
                    GPS activo
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#8b704c]" />{" "}
                    En espera
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" />{" "}
                    Con problema reportado
                  </span>
                </div>
              </div>

              {/* Driver Messages & Problem Alerts Feed */}
              <div className="border border-[#DDD5C8] bg-[#fffdfa] p-5">
                <div className="mb-4 flex items-center gap-2 border-b border-[#DDD5C8] pb-3">
                  <AlertTriangle className="h-4 w-4 text-[#8b704c]" />
                  <h3 className="font-editorial text-2xl">
                    Mensajes de Cadetes
                  </h3>
                </div>

                {(() => {
                  const allMessages = orders.flatMap((o) =>
                    (o.driverMessages || []).map((m) => ({
                      ...m,
                      orderId: o.id,
                      customerName: o.customerName,
                      address: o.address,
                    }))
                  );
                  allMessages.sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime()
                  );

                  if (allMessages.length === 0) {
                    return (
                      <p className="py-8 text-center text-sm text-[#686358]">
                        No hay novedades ni problemas reportados por los
                        cadetes.
                      </p>
                    );
                  }

                  return (
                    <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
                      {allMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`border p-3.5 text-xs ${
                            msg.type === "problema"
                              ? "border-red-300 bg-red-50 text-red-950"
                              : "border-[#DDD5C8] bg-[#F6F1E8] text-[#171715]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">
                              {msg.orderId} · {msg.customerName}
                            </span>
                            <span className="text-[10px] opacity-75">
                              {new Date(msg.createdAt).toLocaleTimeString(
                                "es-AR"
                              )}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-medium">
                            {msg.text}
                          </p>
                          {msg.address && (
                            <p className="mt-1 text-[11px] opacity-75">
                              {msg.address}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Active Deliveries List */}
            <div className="space-y-3">
              <h3 className="font-editorial text-2xl">Envíos a domicilio</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {orders
                  .filter((o) => o.deliveryMode === "envio")
                  .map((order) => (
                    <div
                      key={order.id}
                      className="border border-[#DDD5C8] bg-[#fffdfa] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-xs font-semibold text-[#8b704c]">
                            {order.id} · {order.status.replace("_", " ")}
                          </span>
                          <p className="font-editorial text-2xl">
                            {order.customerName}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#686358]">
                            <MapPin className="h-3.5 w-3.5" />
                            {order.address || "Sin dirección"}
                          </p>
                        </div>
                        {order.tracking?.etaMinutes ? (
                          <span className="bg-[#171715] px-2.5 py-1 text-xs font-medium text-[#D1B17C]">
                            ~{order.tracking.etaMinutes} min
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD5C8] pt-3 text-xs">
                        <span className="text-[#686358]">
                          {order.tracking?.updatedAt
                            ? `GPS: ${new Date(
                                order.tracking.updatedAt
                              ).toLocaleTimeString("es-AR")}`
                            : "Sin señal GPS aún"}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/reparto/${order.id}?token=${order.driverToken || ""}`;
                              navigator.clipboard?.writeText(url);
                              notify("Link de cadete copiado");
                            }}
                            className="bg-[#171715] px-2.5 py-1 text-[#D1B17C]"
                          >
                            Link cadete
                          </button>
                          <Link
                            href={`/pedido/${order.id}`}
                            target="_blank"
                            className="border border-[#c9c0b2] px-2.5 py-1"
                          >
                            Mapa cliente
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-50 border border-[#D1B17C] bg-[#171715] px-5 py-3 text-sm text-[#F6F1E8] shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[#686358]">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-[#c9c0b2] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#171715]"
      />
    </div>
  );
}
