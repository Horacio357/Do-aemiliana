"use client";

import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  Truck,
  Sparkles,
  Scale,
  Plus,
  ChevronDown,
  Ticket,
  Gift,
  Calendar,
  MessageSquare,
  Check,
  Settings,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Product, SiteContent } from "@/lib/types";
import { AsadoCalculator } from "./AsadoCalculator";
import { CartDrawer, CartItem } from "./CartDrawer";
import { ClubCard3D } from "./ClubCard3D";
import { KineticMarquee } from "./KineticMarquee";
import { ParallaxShowcase } from "./ParallaxShowcase";

interface StorefrontProps {
  content: SiteContent;
  products: Product[];
}

const CATEGORIES = [
  "Todos",
  "Vacunos",
  "Aves",
  "Cerdo",
  "Preparados",
  "Embutidos y achuras",
  "Combos",
] as const;

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

const weightFmt = (n: number) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(n);

const normalizeText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function Storefront({ content, products }: StorefrontProps) {
  const [activeCategory, setActiveCategory] = useState<string>("Todos");
  const [activeOccasion, setActiveOccasion] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllProducts, setShowAllProducts] = useState<boolean>(false);
  const [selectedWeights, setSelectedWeights] = useState<Record<string, number>>(
    {}
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [clubModalOpen, setClubModalOpen] = useState(false);
  const [clubMemberName, setClubMemberName] = useState("");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [toast, setToast] = useState<string | null>(null);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [prepThickness, setPrepThickness] = useState("Tradicional");
  const [prepPackaging, setPrepPackaging] = useState("Papel carnicero");

  const { scrollYProgress: pageScroll } = useScroll();
  const scrollBarScaleX = useSpring(pageScroll, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const heroRef = useRef<HTMLElement>(null);
  const storyRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);

  const { scrollYProgress: storyScroll } = useScroll({
    target: storyRef,
    offset: ["start end", "end start"],
  });
  const storyPrimaryY = useTransform(storyScroll, [0, 1], [35, -45]);
  const storySecondaryY = useTransform(storyScroll, [0, 1], [-45, 55]);

  // Hydrate cart & club name from localStorage
  useEffect(() => {
    queueMicrotask(() => {
      setMounted(true);
      try {
        const saved = JSON.parse(
          localStorage.getItem("emiliana-cart-v2") || "[]"
        );
        if (Array.isArray(saved)) {
          setCart(
            saved.filter(
              (i) =>
                typeof i?.id === "string" &&
                typeof i?.qty === "number" &&
                products.some((p) => p.id === i.id)
            )
          );
        }
        const savedName = localStorage.getItem("emiliana-club-name");
        if (savedName) setClubMemberName(savedName);
      } catch {
        // ignore storage errors
      }
    });
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem("emiliana-cart-v2", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const getUnit = (p: Product) => p.unit || (p.combo ? "combo" : "kg");

  const getSelectedWeight = (p: Product) =>
    selectedWeights[p.id] ?? p.defaultWeight;

  const formatQty = (p: Product, n: number) => {
    const unit = getUnit(p);
    return `${weightFmt(n)} ${unit}${unit !== "kg" && n !== 1 ? "s" : ""}`;
  };

  const addToCart = (product: Product, qty: number, prepNote?: string) => {
    if (!product.inStock) {
      showToast("Este corte está temporalmente sin stock.");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id
            ? {
                ...i,
                qty: Math.min(20, Math.round((i.qty + qty) * 100) / 100),
                prepNote: prepNote || i.prepNote,
              }
            : i
        );
      }
      return [...prev, { id: product.id, qty, prepNote }];
    });
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId(null), 1100);
    showToast(`${product.name} agregado a tu pedido`);
  };

  const handleAddCombo = (items: Array<{ product: Product; qty: number }>) => {
    setCart((prev) => {
      const next = [...prev];
      items.forEach(({ product, qty }) => {
        const idx = next.findIndex((i) => i.id === product.id);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            qty: Math.min(20, Math.round((next[idx].qty + qty) * 100) / 100),
          };
        } else {
          next.push({ id: product.id, qty });
        }
      });
      return next;
    });
    showToast("¡Asado armado y agregado a tu pedido!");
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const p = products.find((prod) => prod.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }, [cart, products]);

  const handleChangeCartQty = (id: string, delta: number) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const step = getUnit(product) === "kg" ? 0.5 : 1;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const next = Math.round((item.qty + step * delta) * 100) / 100;
          return next <= 0 ? null : { ...item, qty: Math.min(20, next) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const filteredProducts = useMemo(() => {
    const q = normalizeText(searchQuery);
    return products.filter((p) => {
      const matchCat =
        activeCategory === "Todos" || p.category === activeCategory;
      const matchOcc = !activeOccasion || p.uses.includes(activeOccasion);
      const matchQuery =
        !q || normalizeText(`${p.name} ${p.category} ${p.description}`).includes(q);
      return matchCat && matchOcc && matchQuery;
    });
  }, [products, activeCategory, activeOccasion, searchQuery]);

  const isOverview =
    activeCategory === "Todos" && !activeOccasion && !searchQuery.trim();

  const visibleProducts = useMemo(() => {
    if (!isOverview || showAllProducts) return filteredProducts;
    const featured = filteredProducts.filter((p) => p.featured);
    return (featured.length >= 3 ? featured : filteredProducts).slice(0, 6);
  }, [filteredProducts, isOverview, showAllProducts]);

  const scrollToCatalog = () => {
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
  };

  const totalItemsInCart = cart.length;

  return (
    <div className="min-h-screen bg-[#F6F1E8] pb-20 text-[#171715] md:pb-0">
      {/* Top Scroll Progress Bar */}
      <motion.div
        style={mounted ? { scaleX: scrollBarScaleX, transformOrigin: "0%" } : { scaleX: 0 }}
        className="fixed left-0 right-0 top-0 z-50 h-[3px] bg-[#D1B17C]"
      />
      {/* Announcement Bar */}
      <div className="flex items-center justify-between bg-[#e9dfcf] px-5 py-2 text-[11px] tracking-[0.15em] md:px-14">
        <span className="font-medium">{content.announcementLeft}</span>
        <span className="text-[#686358]">{content.announcementRight}</span>
      </div>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[#37342d] bg-[#171715]/95 text-[#F6F1E8] backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1320px] items-center justify-between gap-6 px-5 md:px-14">
          <a href="#inicio" className="group flex items-center gap-3">
            {content.logoUrl ? (
              <img
                src={content.logoUrl}
                alt={content.brandName}
                className="h-14 w-auto object-contain mix-blend-lighten transition duration-300 group-hover:scale-105 md:h-16"
              />
            ) : (
              <div className="flex flex-col">
                <span className="font-editorial text-2xl font-medium tracking-tight text-[#F6F1E8] transition group-hover:text-[#D1B17C] md:text-3xl">
                  {content.brandName}
                </span>
                <span className="text-[9px] uppercase tracking-[0.3em] text-[#D1B17C]">
                  Carnicería
                </span>
              </div>
            )}
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-8 text-sm lg:flex"
          >
            <a
              href="#catalogo"
              className="relative py-2 transition hover:text-[#D1B17C]"
            >
              Nuestros productos
            </a>
            <a
              href="#inspiracion"
              className="relative py-2 transition hover:text-[#D1B17C]"
            >
              ¿Qué cocinamos?
            </a>
            <a
              href="#club"
              className="relative py-2 text-[#D1B17C] transition hover:opacity-80"
            >
              Club Doña Emiliana
            </a>
            <a
              href="#nosotros"
              className="relative py-2 transition hover:text-[#D1B17C]"
            >
              Nuestra esencia
            </a>
            <a
              href="#faq"
              className="relative py-2 transition hover:text-[#D1B17C]"
            >
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                scrollToCatalog();
                setTimeout(() => searchInputRef.current?.focus(), 450);
              }}
              aria-label="Buscar productos"
              className="hidden h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10 sm:inline-flex"
            >
              <Search className="h-4 w-4" />
            </button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2.5 border border-[#5a5142] px-3.5 py-2 text-sm transition hover:border-[#D1B17C]"
            >
              <ShoppingBag className="h-4 w-4 text-[#D1B17C]" />
              <span className="hidden sm:inline">Mi pedido</span>
              <motion.span
                key={totalItemsInCart}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-[#D1B17C] text-xs font-semibold text-[#171715]"
              >
                {totalItemsInCart}
              </motion.span>
            </motion.button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Abrir menú"
              className="inline-flex h-10 w-10 items-center justify-center lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-[#37342d] bg-[#171715] px-6 py-4 lg:hidden"
            >
              <div className="flex flex-col gap-3 text-sm">
                <a
                  href="#catalogo"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  Nuestros productos
                </a>
                <a
                  href="#inspiracion"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  ¿Qué cocinamos?
                </a>
                <a
                  href="#club"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 text-[#D1B17C]"
                >
                  Club Doña Emiliana
                </a>
                <a
                  href="#nosotros"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  Nuestra esencia
                </a>
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 text-[#b6a78e]"
                >
                  Panel Admin
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section */}
      <section
        id="inicio"
        ref={heroRef}
        className="grid min-h-[610px] grid-cols-1 lg:grid-cols-2"
      >
        <div className="flex flex-col items-start justify-center px-6 py-14 md:px-14 lg:pl-[max(56px,calc((100vw-1320px)/2+56px))] lg:pr-10 lg:py-20">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 flex items-center gap-3 text-xs font-semibold tracking-[0.2em] text-[#6f5c3e]"
          >
            <span className="h-px w-8 bg-[#8d7147]" />
            {content.heroEyebrow}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="font-editorial text-6xl leading-[0.94] tracking-[-0.03em] sm:text-7xl xl:text-[6.5rem]"
          >
            {content.heroTitleLine1}
            <br />
            {content.heroTitleLine2}
            <br />
            <em className="font-medium italic text-[#8b704c]">
              {content.heroTitleAccent}
            </em>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22 }}
            className="my-7 max-w-md text-base leading-relaxed text-[#686358]"
          >
            {content.heroDescription}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.32 }}
          >
            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              href="#catalogo"
              className="inline-flex min-h-[52px] items-center justify-center bg-[#171715] px-8 py-3.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
            >
              {content.heroCta}
            </motion.a>
            <p className="mt-3.5 text-xs text-[#686358]">
              {content.heroCaption}
            </p>
          </motion.div>
        </div>

        <div className="relative min-h-[380px] overflow-hidden bg-[#25261e] lg:min-h-[610px]">
          <motion.img
            style={mounted ? { y: heroImageY } : undefined}
            src="/images/bife.jpg"
            alt="Bife de chorizo artesanal sobre tabla de madera"
            className="absolute inset-0 h-[112%] w-full object-cover object-center brightness-[0.82]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="absolute bottom-10 left-8 z-10 text-[#fff6e8] md:left-10"
          >
            <span className="text-xs tracking-[0.25em]">
              {content.heroPhotoLabel}
            </span>
            <p className="font-editorial mt-2 max-w-xs text-3xl leading-tight md:text-4xl">
              {content.heroPhotoQuote}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Service Strip */}
      <section className="mx-auto max-w-[1320px] px-5 md:px-14">
        <div className="grid grid-cols-1 gap-6 border-b border-[#DDD5C8] py-8 md:grid-cols-3 md:gap-8">
          {content.servicePillars.map((pillar, idx) => {
            const Icon = idx === 0 ? Scale : idx === 1 ? Truck : Sparkles;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className={`flex items-center gap-4 ${
                  idx > 0 ? "md:border-l md:border-[#DDD5C8] md:pl-8" : ""
                }`}
              >
                <Icon className="h-7 w-7 shrink-0 text-[#8b704c]" />
                <div>
                  <p className="text-sm font-medium">{pillar.title}</p>
                  <p className="mt-0.5 text-xs text-[#686358]">
                    {pillar.subtitle}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Scroll-Reactive Kinetic Marquee */}
      <KineticMarquee />

      {/* Catalog Section */}
      <section
        id="catalogo"
        className="mx-auto max-w-[1320px] px-5 py-20 md:px-14 lg:py-24"
      >
        <div className="mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
              {content.catalogEyebrow}
            </p>
            <h2 className="font-editorial text-4xl tracking-tight md:text-6xl">
              {content.catalogTitle}
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#686358]">
            {content.catalogSubtitle}
          </p>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDD5C8] pb-5">
          <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat);
                    setActiveOccasion("");
                    setShowAllProducts(false);
                  }}
                  className={`relative whitespace-nowrap px-4 py-2 text-sm transition ${
                    active ? "text-[#F6F1E8]" : "text-[#171715] hover:bg-[#eae1d2]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeCategoryPill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 bg-[#171715]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          <label className="flex w-full items-center gap-2.5 border border-[#c9c0b2] bg-[#fffdfa]/60 px-3.5 py-2.5 sm:w-64">
            <Search className="h-4 w-4 text-[#686358]" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscá un corte o preparado"
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#686358]/70"
            />
          </label>
        </div>

        <div className="my-5 flex items-center justify-between text-xs text-[#686358]">
          <span>
            {visibleProducts.length < filteredProducts.length
              ? `${visibleProducts.length} de `
              : ""}
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "opción" : "opciones"}
            {activeOccasion ? ` · ${activeOccasion}` : ""}
          </span>
          <span>Precios en pesos argentinos</span>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center">
            <h3 className="font-editorial text-3xl">
              No encontramos ese producto.
            </h3>
            <p className="mt-2 text-sm text-[#686358]">
              Probá con “milanesas”, “asado” o elegí otra categoría.
            </p>
            <button
              onClick={() => {
                setActiveCategory("Todos");
                setActiveOccasion("");
                setSearchQuery("");
              }}
              className="mt-6 bg-[#171715] px-6 py-3 text-sm text-[#F6F1E8]"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {visibleProducts.map((p) => {
                const unit = getUnit(p);
                const weightOptions =
                  unit === "kg" ? [0.5, 1, 1.5, 2] : [1, 2, 3];
                const currentQty = getSelectedWeight(p);
                const isAdded = justAddedId === p.id;

                return (
                  <motion.article
                    key={p.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.28 }}
                    className="group flex flex-col"
                  >
                    <button
                      onClick={() => setDetailProduct(p)}
                      className="relative w-full touch-manipulation overflow-hidden bg-[#171715] p-2 text-left shadow-[0_14px_32px_rgba(23,23,21,0.22)] transition duration-500 group-hover:shadow-[0_20px_40px_rgba(23,23,21,0.34)]"
                    >
                      {/* Blurred ambient glow behind image inside the black frame (desktop GPU) */}
                      <img
                        src={p.image}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="pointer-events-none absolute inset-0 hidden h-full w-full scale-110 object-cover opacity-45 blur-md md:block"
                      />
                      <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#D1B17C]/20 bg-[#171715]">
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                            !p.inStock ? "grayscale opacity-60" : ""
                          }`}
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/55 via-transparent to-[#171715]/15" />
                        <span className="absolute left-3 top-3 border border-[#D1B17C]/35 bg-[#171715]/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F6F1E8] md:backdrop-blur-md">
                          {p.inStock ? p.tag : "Sin stock"}
                        </span>
                      </div>
                    </button>

                    <p className="mt-4 text-[11px] uppercase tracking-[0.18em] text-[#686358]">
                      {p.category}
                    </p>
                    <button
                      onClick={() => setDetailProduct(p)}
                      className="font-editorial mt-1 text-left text-3xl leading-tight transition hover:text-[#8b704c]"
                    >
                      {p.name}
                    </button>
                    <p className="mt-1.5 min-h-[40px] text-sm text-[#686358]">
                      {p.description}
                    </p>

                    <p className="my-3 text-lg font-medium">
                      {money(p.price)}{" "}
                      <span className="text-xs font-normal text-[#686358]">
                        / {unit}
                      </span>
                    </p>

                    <div className="mt-auto flex gap-2">
                      <select
                        value={currentQty}
                        onChange={(e) =>
                          setSelectedWeights((prev) => ({
                            ...prev,
                            [p.id]: Number(e.target.value),
                          }))
                        }
                        aria-label={`Cantidad de ${p.name}`}
                        className="flex-1 border border-[#c9c0b2] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[#171715]"
                      >
                        {weightOptions.map((val) => (
                          <option key={val} value={val}>
                            {formatQty(p, val)}
                          </option>
                        ))}
                      </select>

                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        disabled={!p.inStock}
                        onClick={() => addToCart(p, currentQty)}
                        className={`flex min-w-[120px] items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium transition ${
                          !p.inStock
                            ? "cursor-not-allowed bg-[#c9c0b2] text-[#686358]"
                            : isAdded
                            ? "bg-[#6f5c3e] text-[#F6F1E8]"
                            : "bg-[#171715] text-[#F6F1E8] hover:bg-[#3c372e]"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-4 w-4" /> Agregado
                          </>
                        ) : (
                          <>
                            Agregar <Plus className="h-3.5 w-3.5" />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {isOverview && filteredProducts.length > 6 && (
          <div className="mt-12 flex justify-center">
            <button
              onClick={() => setShowAllProducts((v) => !v)}
              className="border border-[#171715] px-8 py-3.5 text-sm font-medium transition hover:bg-[#171715] hover:text-[#F6F1E8]"
            >
              {showAllProducts
                ? "Ver selección destacada"
                : `Ver los ${filteredProducts.length} productos`}
            </button>
          </div>
        )}

        <p className="mt-8 border-t border-[#DDD5C8] pt-5 text-xs text-[#686358]">
          {content.catalogNote}
        </p>
      </section>

      {/* Interactive Asado Calculator */}
      <AsadoCalculator products={products} onAddCombo={handleAddCombo} />

      {/* Scroll-Connected Parallax Showcase */}
      <ParallaxShowcase
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveOccasion("");
          setShowAllProducts(true);
          scrollToCatalog();
        }}
      />

      {/* Occasions Section */}
      <section
        id="inspiracion"
        className="mx-auto max-w-[1320px] px-5 py-20 md:px-14 lg:py-24"
      >
        <div className="mb-9">
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
            {content.inspirationEyebrow}
          </p>
          <h2 className="font-editorial text-4xl tracking-tight md:text-6xl">
            {content.inspirationTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {content.occasions.map((occ, idx) => (
            <motion.button
              key={occ.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              onClick={() => {
                setActiveCategory(occ.targetCategory);
                setActiveOccasion(occ.targetOccasion);
                setShowAllProducts(true);
                scrollToCatalog();
              }}
              className="group relative min-h-[340px] overflow-hidden bg-[#171715] text-left text-white"
            >
              <img
                src={occ.image}
                alt={occ.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover brightness-[0.72] transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-7 left-7 right-6 z-10">
                <small className="text-[11px] uppercase tracking-[0.18em] text-[#D1B17C]">
                  {occ.eyebrow}
                </small>
                <strong className="font-editorial mt-2 mb-4 block text-4xl font-medium leading-none">
                  {occ.title}
                </strong>
                <span className="border-b border-[#bdad95] pb-1 text-xs">
                  {occ.cta}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Club Doña Emiliana */}
      <section
        id="club"
        className="border-t border-[#d8cdbb] bg-[#eae2d4] py-20 lg:py-24"
      >
        <div className="mx-auto max-w-[1320px] px-5 md:px-14">
          <div className="grid grid-cols-1 items-center gap-12 pb-16 lg:grid-cols-2">
            <div>
              <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-[#80633d]">
                {content.clubEyebrow}
              </p>
              <h2 className="font-editorial text-5xl leading-[0.98] tracking-tight md:text-7xl">
                {content.clubTitle}{" "}
                <em className="font-medium italic text-[#866640]">
                  {content.clubTitleAccent}
                </em>
              </h2>
              <p className="mt-6 max-w-md text-base leading-relaxed text-[#625b50]">
                {content.clubDescription}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-6">
                <button
                  onClick={() => setClubModalOpen(true)}
                  className="bg-[#171715] px-7 py-3.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#4a3c29]"
                >
                  Personalizá tu tarjeta
                </button>
              </div>
              <p className="mt-4 max-w-sm text-xs text-[#686358]">
                {content.clubDisclaimer}
              </p>
            </div>

            <div>
              <ClubCard3D memberName={clubMemberName} logoUrl={content.logoUrl} />
              <p className="font-editorial mt-4 text-center text-xl text-[#766245]">
                Un vínculo que va más allá de la compra.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 border-t border-[#ccbeaa] pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Ticket,
                title: "Beneficios del club",
                desc: "Promociones en cortes y combos seleccionados para tu mesa.",
              },
              {
                icon: Gift,
                title: "Pequeños grandes detalles",
                desc: "Atención especial de cumpleaños y sorpresas de temporada.",
              },
              {
                icon: Calendar,
                title: "Encuentros para disfrutar",
                desc: "Invitaciones a degustaciones y nuevos lanzamientos.",
              },
              {
                icon: MessageSquare,
                title: "A tu gusto, a tu ritmo",
                desc: "Guardamos tus preferencias de corte para cada pedido.",
              },
            ].map((b, i) => (
              <div
                key={i}
                className={i > 0 ? "lg:border-l lg:border-[#ccbeaa] lg:pl-7" : ""}
              >
                <b.icon className="mb-4 h-7 w-7 text-[#87683c]" />
                <h3 className="font-editorial text-2xl">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#625b50]">
                  {b.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Story Section (Second Connected Parallax) */}
      <section
        id="nosotros"
        ref={storyRef}
        className="grid grid-cols-1 overflow-hidden bg-[#171715] text-[#F6F1E8] lg:grid-cols-2"
      >
        <div className="relative flex min-h-[460px] items-center justify-center overflow-hidden p-8 lg:min-h-[640px] lg:p-14">
          {/* Connecting golden line */}
          <div className="pointer-events-none absolute inset-y-12 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#D1B17C]/50 to-transparent" />

          <div className="relative z-10 grid w-full max-w-lg grid-cols-2 items-center gap-3 sm:gap-5">
            <motion.div
              style={mounted ? { y: storyPrimaryY } : undefined}
              className="relative overflow-hidden border border-[#3a362e] bg-[#0f0f0d] p-2 shadow-[0_25px_50px_rgba(0,0,0,0.6)]"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src="/images/combos.jpg"
                  alt="Selección de cortes Doña Emiliana"
                  loading="lazy"
                  className="h-full w-full object-cover brightness-[0.85]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/75 via-transparent to-transparent" />
              </div>
            </motion.div>

            <motion.div
              style={mounted ? { y: storySecondaryY } : undefined}
              className="relative mt-8 overflow-hidden border border-[#D1B17C]/35 bg-[#0f0f0d] p-2 shadow-[0_25px_50px_rgba(0,0,0,0.65)] sm:mt-12"
            >
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src="/images/bife.jpg"
                  alt="Bife de chorizo artesanal"
                  loading="lazy"
                  className="h-full w-full object-cover brightness-[0.88]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171715]/75 via-transparent to-transparent" />
              </div>
            </motion.div>
          </div>

          <span className="absolute bottom-6 left-8 z-10 text-[11px] tracking-[0.18em] text-white/80">
            LO COTIDIANO TAMBIÉN PUEDE SER ESPECIAL.
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col justify-center px-6 py-16 md:px-14 lg:px-16"
        >
          <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-[#D1B17C]">
            {content.storyEyebrow}
          </p>
          <h2 className="font-editorial mb-6 text-5xl leading-[0.98] md:text-6xl">
            {content.storyTitle}{" "}
            <em className="font-medium italic text-[#D1B17C]">
              {content.storyTitleAccent}
            </em>
          </h2>
          <p className="mb-4 text-base leading-relaxed text-[#c7c1b7]">
            {content.storyParagraph1}
          </p>
          <p className="text-base leading-relaxed text-[#c7c1b7]">
            {content.storyParagraph2}
          </p>
          <div className="font-editorial mt-8 border-t border-[#464037] pt-6 text-2xl text-[#D1B17C]">
            {content.storySignoff}
          </div>
        </motion.div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-[1320px] px-5 py-20 text-center md:px-14">
        <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
          {content.howEyebrow}
        </p>
        <h2 className="font-editorial text-4xl md:text-6xl">
          {content.howTitle}
        </h2>

        <div className="my-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Armá tu pedido",
              desc: "Elegí tus cortes por kilo o por pack sin necesidad de registrarte.",
            },
            {
              step: "02",
              title: "Confirmamos el peso",
              desc: "Preparamos tu pedido en mostrador y te confirmamos el importe exacto.",
            },
            {
              step: "03",
              title: "Recibí o retirá",
              desc: "Coordiná envío a domicilio en Yerba Buena o retiro sin espera.",
            },
          ].map((item) => (
            <div key={item.step} className="mx-auto max-w-xs">
              <span className="font-editorial text-4xl text-[#8b704c]">
                {item.step}
              </span>
              <h3 className="font-editorial mt-3 text-3xl">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#686358]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <button
          onClick={scrollToCatalog}
          className="bg-[#171715] px-8 py-3.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e]"
        >
          Empezar mi pedido
        </button>
      </section>

      {/* FAQ Section */}
      <section
        id="faq"
        className="mx-auto grid max-w-[1320px] grid-cols-1 gap-12 border-t border-[#DDD5C8] px-5 py-16 md:px-14 lg:grid-cols-[1fr_1.5fr]"
      >
        <div>
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-[#7f6848]">
            {content.faqEyebrow}
          </p>
          <h2 className="font-editorial text-5xl">{content.faqTitle}</h2>
        </div>

        <div className="divide-y divide-[#DDD5C8]">
          {content.faqs.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={idx} className="py-5 first:pt-0">
                <button
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-base font-medium"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 pr-8 text-sm leading-relaxed text-[#686358]">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative overflow-hidden border-t border-[#3b3831] bg-[#23221E] pt-14 text-[#F6F1E8] md:pt-16">
        {/* Diffused background logo watermark */}
        {content.logoUrl && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <img
              src={content.logoUrl}
              alt=""
              aria-hidden="true"
              className="h-[340px] w-auto scale-125 object-contain opacity-[0.09] blur-[3px] mix-blend-lighten md:h-[380px]"
              style={{
                maskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 75%)",
                WebkitMaskImage:
                  "radial-gradient(circle, rgba(0,0,0,1) 25%, rgba(0,0,0,0) 75%)",
              }}
            />
          </div>
        )}

        <div className="relative z-10 mx-auto grid max-w-[1320px] grid-cols-1 gap-8 px-5 pb-12 md:grid-cols-3 md:gap-10 md:px-14">
          <div>
            {content.logoUrl ? (
              <a
                href="#inicio"
                className="group inline-block transition duration-500 hover:drop-shadow-[0_0_20px_rgba(209,177,124,0.35)]"
              >
                <img
                  src={content.logoUrl}
                  alt={content.brandName}
                  className="h-24 w-auto object-contain opacity-90 mix-blend-lighten transition duration-500 group-hover:opacity-100"
                  style={{
                    maskImage:
                      "radial-gradient(ellipse at center, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
                    WebkitMaskImage:
                      "radial-gradient(ellipse at center, rgba(0,0,0,1) 55%, rgba(0,0,0,0) 100%)",
                  }}
                />
              </a>
            ) : (
              <p className="font-editorial text-3xl">{content.brandName}</p>
            )}
            <p className="mt-3 text-sm text-[#bdb5a8]">
              {content.footerTagline}
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm text-[#c9c1b4]">
            <p className="mb-2 font-medium text-[#F6F1E8]">Nuestra mesa</p>
            <a href="#catalogo" className="hover:text-[#D1B17C]">
              Nuestros productos
            </a>
            <a href="#inspiracion" className="hover:text-[#D1B17C]">
              ¿Qué cocinamos?
            </a>
            <a href="#club" className="hover:text-[#D1B17C]">
              Club Doña Emiliana
            </a>
            <a href="#nosotros" className="hover:text-[#D1B17C]">
              Nuestra esencia
            </a>
          </div>

          <div className="text-sm text-[#bdb5a8]">
            <p className="mb-2 font-medium text-[#F6F1E8]">
              {content.footerLocationTitle}
            </p>
            <p className="leading-relaxed">{content.footerLocationText}</p>
            <Link
              href="/admin"
              className="mt-5 inline-flex items-center gap-2 border border-[#464037] px-3.5 py-2 text-xs text-[#D1B17C] transition hover:border-[#D1B17C]"
            >
              <Settings className="h-3.5 w-3.5" />
              Administrar tienda
            </Link>
          </div>
        </div>

        <div className="relative z-10 border-t border-[#3b3831]">
          <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-2 px-5 py-5 text-xs text-[#aaa294] sm:flex-row md:px-14">
            <span>© 2026 {content.brandName} · Carnicería</span>
            <span>Yerba Buena, Tucumán</span>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {detailProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailProduct(null)}
              className="fixed inset-0 bg-[#171715]/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto bg-[#F6F1E8] shadow-2xl md:grid-cols-2"
            >
              <button
                onClick={() => setDetailProduct(null)}
                aria-label="Cerrar detalle"
                className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center bg-[#F6F1E8] text-[#171715] shadow"
              >
                <X className="h-5 w-5" />
              </button>

              <img
                src={detailProduct.image}
                alt={detailProduct.name}
                className="h-64 w-full object-cover md:h-full"
              />

              <div className="flex flex-col justify-center p-7 md:p-9">
                <p className="text-xs uppercase tracking-[0.18em] text-[#686358]">
                  {detailProduct.category} · {detailProduct.uses.join(" / ")}
                </p>
                <h2 className="font-editorial mt-2 text-4xl">
                  {detailProduct.name}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#686358]">
                  {detailProduct.detail}
                </p>

                <p className="my-4 text-2xl font-medium">
                  {money(detailProduct.price)}{" "}
                  <span className="text-xs font-normal text-[#686358]">
                    / {getUnit(detailProduct)}
                  </span>
                </p>

                {/* Preparation Chips */}
                {getUnit(detailProduct) === "kg" && (
                  <div className="mb-5 space-y-3 border-t border-[#DDD5C8] pt-4">
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#686358]">
                        Grosor del corte
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {["Fino", "Tradicional", "Grueso"].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setPrepThickness(opt)}
                            className={`border px-3 py-1 text-xs transition ${
                              prepThickness === opt
                                ? "border-[#171715] bg-[#171715] text-[#F6F1E8]"
                                : "border-[#c9c0b2] bg-white/70"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#686358]">
                        Envasado
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {["Papel carnicero", "Al vacío"].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setPrepPackaging(opt)}
                            className={`border px-3 py-1 text-xs transition ${
                              prepPackaging === opt
                                ? "border-[#171715] bg-[#171715] text-[#F6F1E8]"
                                : "border-[#c9c0b2] bg-white/70"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <button
                  disabled={!detailProduct.inStock}
                  onClick={() => {
                    const note =
                      getUnit(detailProduct) === "kg"
                        ? `${prepThickness} · ${prepPackaging}`
                        : undefined;
                    addToCart(
                      detailProduct,
                      getSelectedWeight(detailProduct),
                      note
                    );
                    setDetailProduct(null);
                  }}
                  className="w-full bg-[#171715] py-3.5 text-sm font-medium text-[#F6F1E8] transition hover:bg-[#3c372e] disabled:bg-[#c9c0b2]"
                >
                  {detailProduct.inStock
                    ? `Agregar ${formatQty(
                        detailProduct,
                        getSelectedWeight(detailProduct)
                      )}`
                    : "Sin stock"}
                </button>

                <div className="mt-6 border-t border-[#DDD5C8] pt-4 text-xs leading-relaxed text-[#686358]">
                  <strong className="text-[#171715]">Para tu mesa:</strong>{" "}
                  {detailProduct.tip}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Club Modal */}
      <AnimatePresence>
        {clubModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setClubModalOpen(false)}
              className="fixed inset-0 bg-[#171715]/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-md bg-[#F6F1E8] p-8 shadow-2xl"
            >
              <button
                onClick={() => setClubModalOpen(false)}
                className="absolute right-4 top-4 text-[#686358] hover:text-[#171715]"
              >
                <X className="h-5 w-5" />
              </button>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#80633d]">
                CLUB DOÑA EMILIANA
              </p>
              <h3 className="font-editorial mt-2 text-4xl">
                Tu tarjeta personal
              </h3>
              <p className="mt-2 text-sm text-[#686358]">
                Escribí tu nombre para personalizar tu tarjeta de socio en la
                página.
              </p>
              <input
                type="text"
                value={clubMemberName}
                onChange={(e) => {
                  setClubMemberName(e.target.value);
                  try {
                    localStorage.setItem("emiliana-club-name", e.target.value);
                  } catch {
                    // ignore
                  }
                }}
                placeholder="Ej. Familia García"
                className="mt-5 w-full border border-[#c9c0b2] bg-[#fffdfa] px-4 py-3 text-sm outline-none focus:border-[#171715]"
              />
              <button
                onClick={() => setClubModalOpen(false)}
                className="mt-5 w-full bg-[#171715] py-3.5 text-sm font-medium text-[#F6F1E8]"
              >
                Listo, ver mi tarjeta
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        whatsappNumber={content.whatsappNumber}
        onChangeQty={handleChangeCartQty}
        onRemove={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
        onClearCart={() => setCart([])}
        onScrollToCatalog={scrollToCatalog}
      />

      {/* Sticky Mobile Checkout Bar */}
      <AnimatePresence>
        {totalItemsInCart > 0 && !cartOpen && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed bottom-3 left-3 right-3 z-40 md:hidden"
          >
            <button
              onClick={() => setCartOpen(true)}
              className="flex w-full items-center justify-between border border-[#D1B17C]/60 bg-[#171715] px-5 py-3.5 text-[#F6F1E8] shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D1B17C] text-xs font-bold text-[#171715]">
                  {totalItemsInCart}
                </span>
                <div className="text-left">
                  <p className="text-[11px] uppercase tracking-wider text-[#D1B17C]">
                    Mi pedido
                  </p>
                  <p className="text-sm font-semibold">{money(cartTotal)}</p>
                </div>
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#D1B17C]">
                Ver pedido →
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 border border-[#D1B17C] bg-[#171715] px-5 py-3 text-sm text-[#F6F1E8] shadow-xl md:bottom-6"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
