import { useState, useEffect, useRef } from "react";
import { Switch, Route, Router as WouterRouter, Link, useLocation, Redirect } from "wouter";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { AdminLogin } from "@/pages/admin/login";
import { AdminDashboard } from "@/pages/admin/dashboard";
import { AdminProducts } from "@/pages/admin/products";
import { AdminProductForm } from "@/pages/admin/product-form";
import { AdminOrders } from "@/pages/admin/orders";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { useSession } from "@/hooks/use-session";
import {
  useGetFeaturedProducts,
  useListProducts,
  useGetCategories,
  useGetCart,
  useAddToCart,
  useUpdateCartItem,
  useRemoveCartItem,
  useCreateOrder,
  useCreatePaymentPreference,
  useGetStoreStats,
  getGetCartQueryKey,
  getGetFeaturedProductsQueryKey,
  getGetCategoriesQueryKey,
  getListProductsQueryKey,
} from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const WA_LINK = "https://chat.whatsapp.com/FoiJu9ne2cQ2WuVYKPrIY1";
const WA_SALES = "573206610841";
const SIZES = ["S", "M", "L", "XL", "XXL"];

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5000 } },
});

interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  category: string;
  imageUrl: string | null;
  images: string[];
  sizes: string[];
  colors: string[];
  inStock: boolean;
  stockQuantity?: number | null;
  featured: boolean;
  tags: string[];
  handle?: string | null;
  createdAt: string;
}

function useProductByHandle(handle: string) {
  return useQuery<Product>({
    queryKey: ["product-handle", handle],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/products/handle/${handle}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!handle,
    staleTime: 60000,
  });
}

function useProductById(id: string) {
  return useQuery<Product>({
    queryKey: ["product-id", id],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/products/${id}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!id,
    staleTime: 60000,
  });
}

function ProductDetailById({ params }: { params: { id: string } }) {
  const { data, isLoading, isError } = useProductById(params.id);
  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-muted-foreground animate-pulse tracking-widest text-xs">CARGANDO...</div>
    </div>
  );
  if (isError || !data) return (
    <div className="text-center py-20">
      <div className="text-muted-foreground tracking-widest text-xs">PIEZA NO ENCONTRADA</div>
    </div>
  );
  return <ProductDetailView product={data} />;
}

/* ─── AUDIO BANNER ─────────────────────────────────────────── */
function AudioBanner({ playing, muted, onActivate, onToggle }: {
  playing: boolean;
  muted: boolean;
  onActivate: () => void;
  onToggle: () => void;
}) {
  if (playing) {
    return (
      <button
        onClick={onToggle}
        className="fixed top-3 right-3 z-[9999] flex items-center gap-2 bg-black/85 border border-white/20 px-3 py-1.5 text-[10px] tracking-[0.25em] font-mono text-white/60 hover:text-white hover:border-white/50 transition-all backdrop-blur-sm cursor-pointer select-none"
      >
        <span className={`inline-block w-1.5 h-1.5 rounded-full ${muted ? "bg-white/30" : "bg-white animate-pulse"}`} />
        {muted ? "ACTIVAR AUDIO" : "SILENCIAR"}
      </button>
    );
  }
  return (
    <div
      onClick={onActivate}
      className="audio-activate-bar fixed top-0 left-0 right-0 z-[9999] w-full flex items-center justify-center gap-4 py-2 bg-black/95 border-b border-white/15 text-[10px] font-mono tracking-[0.4em] uppercase text-white/70 hover:text-white hover:bg-black transition-colors cursor-pointer select-none backdrop-blur-sm"
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
      ARTAN SONANDO — TOCA PARA ACTIVAR
      <span className="text-white/35 ml-2">▶ UNMUTE</span>
    </div>
  );
}

/* ─── BOOT SCREEN ─────────────────────────────────────────── */
function BootScreen({ onDone }: { onDone: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const bootLines = [
    "CREW SHOWROOM — SISTEMA v1.0",
    "VERIFICANDO SEÑAL...",
    "CARGANDO CATÁLOGO...",
    "ACCESO: COMUNIDAD",
    "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 100%",
    "BIENVENIDO A CREW //",
  ];

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      if (i < bootLines.length) {
        setLines((prev) => [...prev, bootLines[i]]);
        i++;
      } else {
        clearInterval(interval);
        setTimeout(onDone, 150);
      }
    }, 70);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="boot-overlay">
      <div className="relative z-10 font-mono text-sm md:text-base w-full max-w-xl px-8">
        {lines.map((line, i) => (
          <div key={i} className="mb-1 text-white">
            &gt; {line}
          </div>
        ))}
        {lines.length < bootLines.length && (
          <span className="animate-pulse text-white">_</span>
        )}
      </div>
    </div>
  );
}

/* ─── PRODUCT CARD ─────────────────────────────────────────── */
function ProductCard({ p, size = "md" }: { p: Product; size?: "sm" | "md" }) {
  const href = `/product-id/${p.id}`;
  return (
    <Link
      href={href}
      className="product-card block border border-border hover:border-foreground transition-all duration-300 group"
    >
      <div className="aspect-[3/4] bg-card border-b border-border relative overflow-hidden flex items-center justify-center">
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            className="w-full h-full object-cover transition-all duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs tracking-widest">
            <span>[ SIN IMAGEN ]</span>
          </div>
        )}
        <div className="absolute top-2 right-2 text-xs border border-border bg-background/90 px-2 py-1 uppercase tracking-wider">
          {p.category}
        </div>
        {!p.inStock && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
            <span className="text-xs tracking-widest text-white border border-white/40 px-3 py-1">
              AGOTADO
            </span>
          </div>
        )}
      </div>
      <div className={`${size === "sm" ? "p-3" : "p-4"} flex justify-between items-start gap-2`}>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-xs uppercase tracking-wide truncate">{p.name}</div>
          {p.sizes && p.sizes.length > 0 && (
            <div className="text-xs text-muted-foreground mt-1 truncate">
              {p.sizes.join(" · ")}
            </div>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          {p.originalPrice && (
            <div className="text-xs text-muted-foreground line-through">
              ${Number(p.originalPrice).toLocaleString("es-CO")}
            </div>
          )}
          <div className="font-bold text-xs">
            ${Number(p.price).toLocaleString("es-CO")}
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─── SCRAMBLE CATALOG BUTTON ──────────────────────────────── */
function ScrambleCatalogButton({
  href,
  label,
  className = "",
  variant = "dark",
  onHoverChange,
}: {
  href: string;
  label: string;
  className?: string;
  variant?: "dark" | "light";
  onHoverChange?: (h: boolean) => void;
}) {
  const btnRef = useRef<HTMLAnchorElement>(null);
  const [text, setText] = useState(label);
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789█▓░×—·";

  const scramble = (target: string, onDone?: () => void) => {
    if (timerRef.current) clearInterval(timerRef.current);
    let step = 0;
    const printable = target.replace(/ /g, "").length;
    const steps = printable * 4;
    timerRef.current = setInterval(() => {
      setText(
        target.split("").map((ch, i) => {
          if (ch === " " || ch === "—" || ch === "·") return ch;
          if (i < Math.floor(step / 4)) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        }).join("")
      );
      step++;
      if (step > steps) {
        clearInterval(timerRef.current!);
        setText(target);
        onDone?.();
      }
    }, 22);
  };

  useEffect(() => {
    setText(label);
  }, [label]);

  useEffect(() => {
    const schedule = () => {
      idleRef.current = setTimeout(() => {
        if (!hovered) scramble(label, schedule);
        else schedule();
      }, 4500);
    };
    schedule();
    return () => {
      if (idleRef.current) clearTimeout(idleRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hovered, label]);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 16;
    const y = ((e.clientY - r.top) / r.height - 0.5) * 9;
    btnRef.current.style.transform = `translate(${x}px, ${y}px) scale(1.06)`;
  };

  const handleMouseLeave = () => {
    setHovered(false);
    onHoverChange?.(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setText(label);
    if (btnRef.current) btnRef.current.style.transform = "";
  };

  const isDark = variant === "dark";

  return (
    <span className="relative inline-flex flex-col items-center gap-2">
      <a
        ref={btnRef}
        href={href}
        className={`${isDark ? "catalog-cta-dark" : "catalog-cta-light"} relative inline-flex items-center justify-center overflow-visible select-none ${className}`}
        style={{ transition: "transform 0.15s cubic-bezier(0.23,1,0.32,1)", fontFamily: "'Space Mono', monospace" }}
        onMouseEnter={() => { setHovered(true); onHoverChange?.(true); scramble(label); }}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onClick={() => { setClicked(true); setTimeout(() => setClicked(false), 500); }}
      >
        {/* Pulsing rings — dark variant only */}
        {isDark && <span className="catalog-ring" aria-hidden />}
        {isDark && <span className="catalog-ring catalog-ring-delay" aria-hidden />}

        <span className={`relative flex items-center justify-center ${isDark ? "px-12 py-4" : "px-10 py-3"} text-xs tracking-[0.55em] uppercase font-bold border overflow-hidden transition-colors duration-200 ${isDark ? "border-white text-white" : "border-foreground text-foreground"}`}>
          {isDark && <span className="catalog-scan-line" aria-hidden />}
          <span className={`absolute inset-0 transition-transform duration-300 ease-out origin-left ${hovered ? "scale-x-100" : "scale-x-0"} ${isDark ? "bg-white" : "bg-foreground"}`} />
          {clicked && <span className={`absolute inset-0 animate-ping rounded-none ${isDark ? "bg-white/20" : "bg-foreground/20"}`} />}
          <span className={`relative z-10 transition-colors duration-200 ${hovered ? (isDark ? "text-black" : "text-background") : ""}`}>{text}</span>
        </span>

        {/* Corner brackets */}
        {(["tl","tr","bl","br"] as const).map((c) => (
          <span key={c} className={`absolute w-3 h-3 border-2 transition-all duration-300 pointer-events-none ${isDark ? "border-white" : "border-foreground"} ${
            c === "tl" ? `top-0 left-0 border-r-0 border-b-0 ${hovered ? "-translate-x-2 -translate-y-2 opacity-100" : "opacity-0"}` :
            c === "tr" ? `top-0 right-0 border-l-0 border-b-0 ${hovered ? "translate-x-2 -translate-y-2 opacity-100" : "opacity-0"}` :
            c === "bl" ? `bottom-0 left-0 border-r-0 border-t-0 ${hovered ? "-translate-x-2 translate-y-2 opacity-100" : "opacity-0"}` :
                         `bottom-0 right-0 border-l-0 border-t-0 ${hovered ? "translate-x-2 translate-y-2 opacity-100" : "opacity-0"}`
          }`} />
        ))}
      </a>
      {/* Urgency text — dark only */}
      {isDark && (
        <span className={`text-[9px] tracking-[0.3em] font-mono uppercase transition-all duration-500 pointer-events-none select-none ${hovered ? "opacity-100 text-white" : "opacity-40 text-white/60"}`}>
          STOCK LIMITADO · TOCAR PARA EXPLORAR
        </span>
      )}
    </span>
  );
}

/* ─── HERO BANNER ──────────────────────────────────────────── */
const CATALOG_HINTS = [
  "HOODIES · CAPS · SHORTS",
  "MARCAS INTERNACIONALES",
  "STOCK LIMITADO",
  "NUEVAS LLEGADAS ↗",
  "PIEZAS ÚNICAS",
];

const COMMUNITY_PERKS = [
  "✦ DROPS ANTES QUE NADIE",
  "✦ DESCUENTOS EXCLUSIVOS",
  "✦ ACCESO AL SHOWROOM",
];

interface StoreStats {
  totalProducts?: number;
  totalOrders?: number;
  categories?: number;
}

function HeroBanner({ stats }: { stats: StoreStats | undefined }) {
  const [catalogHover, setCatalogHover] = useState(false);
  const [communityHover, setCommunityHover] = useState(false);
  const [hintIdx, setHintIdx] = useState(0);
  const [perkIdx, setPerkIdx] = useState(0);
  const [catalogClicked, setCatalogClicked] = useState(false);
  const [viewers] = useState(() => Math.floor(Math.random() * 30) + 12);

  useEffect(() => {
    if (!catalogHover) return;
    const t = setInterval(() => setHintIdx((i) => (i + 1) % CATALOG_HINTS.length), 1200);
    return () => clearInterval(t);
  }, [catalogHover]);

  useEffect(() => {
    if (!communityHover) return;
    const t = setInterval(() => setPerkIdx((i) => (i + 1) % COMMUNITY_PERKS.length), 900);
    return () => clearInterval(t);
  }, [communityHover]);

  return (
    <section className="relative overflow-hidden border border-border group">
      <img
        src="/banner-hero.jpg"
        alt="CREW Select Shop"
        className="w-full object-cover transition-transform duration-700 group-hover:scale-[1.015]"
        style={{ maxHeight: "480px", objectPosition: "center" }}
      />

      {/* Live viewers badge */}
      <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/80 border border-white/10 px-3 py-1.5 backdrop-blur-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
        <span className="text-white text-[10px] tracking-widest">{viewers} VIENDO AHORA</span>
      </div>

      {/* CTA buttons */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-4 pb-6">

        {/* ── VER CATÁLOGO ── */}
        <div className="relative flex flex-col items-center gap-2">
          {/* Hint bubble — appears on hover */}
          <div
            className="transition-all duration-300 overflow-hidden"
            style={{ maxHeight: catalogHover ? "40px" : "0px", opacity: catalogHover ? 1 : 0 }}
          >
            <div className="bg-black border border-white/20 px-4 py-1.5 text-center whitespace-nowrap">
              <span className="text-white text-[10px] tracking-widest transition-all duration-300">
                {CATALOG_HINTS[hintIdx]}
              </span>
            </div>
          </div>

          <ScrambleCatalogButton
            href="/shop"
            label={stats?.totalProducts ? `${stats.totalProducts} PIEZAS — VER TODO` : "VER CATÁLOGO"}
            onHoverChange={(h) => { setCatalogHover(h); if (h) setHintIdx(0); }}
          />

          {/* Stock urgency tag */}
          <div
            className="transition-all duration-300 overflow-hidden"
            style={{ maxHeight: catalogHover ? "24px" : "0px", opacity: catalogHover ? 1 : 0 }}
          >
            <span className="text-[9px] tracking-[0.4em] text-red-400 animate-pulse">
              ● STOCK LIMITADO
            </span>
          </div>
        </div>

        {/* ── COMUNIDAD ── */}
        <div className="relative flex flex-col items-center gap-2">
          {/* Perk bubble — appears on hover */}
          <div
            className="transition-all duration-300 overflow-hidden"
            style={{ maxHeight: communityHover ? "40px" : "0px", opacity: communityHover ? 1 : 0 }}
          >
            <div className="bg-white border border-black/10 px-4 py-1.5 text-center whitespace-nowrap">
              <span className="text-black text-[10px] tracking-widest">
                {COMMUNITY_PERKS[perkIdx]}
              </span>
            </div>
          </div>

          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="relative bg-white text-black px-8 py-3 text-xs tracking-[0.4em] uppercase font-bold transition-all duration-200 hover:px-10 hover:tracking-[0.6em] border border-transparent hover:border-black/20 flex items-center gap-2"
            onMouseEnter={() => { setCommunityHover(true); setPerkIdx(0); }}
            onMouseLeave={() => setCommunityHover(false)}
          >
            <span
              className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0"
              style={{ animation: "pulse 1.4s ease-in-out infinite" }}
            />
            COMUNIDAD
          </a>

          {/* Members count */}
          <div
            className="transition-all duration-300 overflow-hidden"
            style={{ maxHeight: communityHover ? "24px" : "0px", opacity: communityHover ? 1 : 0 }}
          >
            <span className="text-[9px] tracking-[0.4em] text-white/60">
              ACCESO GRATIS · SOLO POR WHATSAPP
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── HOME ─────────────────────────────────────────────────── */
function Home() {
  const { data: featured, isLoading } = useGetFeaturedProducts({
    query: { queryKey: getGetFeaturedProductsQueryKey(), staleTime: 0, refetchOnMount: true },
  });
  const { data: stats } = useGetStoreStats();

  return (
    <div className="flex flex-col gap-20">
      {/* HERO BANNER — main image */}
      <HeroBanner stats={stats} />

      {/* HERO */}
      <section className="min-h-[80vh] flex flex-col items-center justify-center text-center gap-6 relative border-b border-border pb-16">
        <p className="text-xs tracking-[0.6em] text-muted-foreground">PEREIRA // COLOMBIA</p>
        <h1
          className="glitch-text text-6xl md:text-[9rem] font-bold tracking-tighter leading-none"
          data-text="CREW"
        >
          CREW
        </h1>
        <p className="text-xs tracking-[0.4em] text-muted-foreground max-w-xs">
          SHOWROOM PRIVADO — PIEZAS SELECCIONADAS
        </p>
        <div className="flex gap-4 mt-6 flex-wrap justify-center">
          <ScrambleCatalogButton href="/shop" label="VER CATÁLOGO" variant="light" />
          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-border px-10 py-3 text-xs tracking-[0.4em] uppercase text-muted-foreground hover:border-foreground hover:text-foreground transition-colors"
          >
            UNIRME A LA COMUNIDAD
          </a>
        </div>
        {stats && (
          <div className="flex gap-10 mt-8 text-xs text-muted-foreground tracking-widest flex-wrap justify-center">
            <span>{stats.totalProducts} PIEZAS</span>
            <span>·</span>
            <span>{stats.categories} COLECCIONES</span>
            <span>·</span>
            <span>SHOWROOM PRIVADO</span>
          </div>
        )}
      </section>

      {/* SHOWROOM VALUE SECTION */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-0 border border-border">
        <div className="relative overflow-hidden min-h-[420px] border-b md:border-b-0 md:border-r border-border">
          <img
            src="/showroom.jpeg"
            alt="CREW Showroom"
            className="absolute inset-0 w-full h-full object-cover grayscale"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 p-10 md:p-12 flex flex-col justify-end h-full gap-4">
            <p className="text-xs tracking-[0.5em] text-white/60">CREW // SHOWROOM PRIVADO</p>
            <h2 className="text-3xl md:text-5xl font-bold leading-tight text-white">
              La prenda<br />es el mensaje.
            </h2>
            <Link
              href="/showroom"
              className="text-xs tracking-[0.3em] uppercase border-b border-white/60 pb-1 self-start text-white/80 hover:text-white hover:border-white transition-colors"
            >
              CONOCE EL SHOWROOM &rsaquo;
            </Link>
          </div>
        </div>
        <div className="p-10 md:p-16 flex flex-col gap-8">
          {[
            {
              n: "01",
              title: "ATENCIÓN PERSONALIZADA",
              desc: "Un asesor dedicado para ti. Te guiamos desde la selección hasta el fit perfecto.",
            },
            {
              n: "02",
              title: "PIEZAS EXCLUSIVAS",
              desc: "Merch con stock ilimitado de marcas en tendencia global, prendas top.",
            },
            {
              n: "03",
              title: "COMUNIDAD PRIMERO",
              desc: "Los miembros de la comunidad tienen acceso anticipado a nuevas colecciones y promociones.",
            },
          ].map(({ n, title, desc }) => (
            <div key={n} className="flex gap-4">
              <span className="text-xs text-muted-foreground tracking-widest pt-1 flex-shrink-0 w-6">{n}</span>
              <div>
                <div className="text-xs font-bold tracking-widest uppercase mb-1">{title}</div>
                <div className="text-xs text-muted-foreground leading-relaxed">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* LATEST DROPS */}
      <section>
        <div className="flex items-center gap-4 mb-8">
          <h2 className="text-xs tracking-[0.5em] text-muted-foreground uppercase">COLECCIÓN DESTACADA</h2>
          <div className="flex-1 h-px bg-border" />
          <Link href="/shop" className="text-xs text-muted-foreground tracking-widest hover:text-foreground transition-colors">
            VER TODO &rsaquo;
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-border aspect-[3/4] animate-pulse bg-card" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(featured as unknown as Product[] | undefined)?.slice(0, 6).map((p) => (
              <ProductCard key={p.id} p={p} size="md" />
            ))}
          </div>
        )}
      </section>

      {/* IDENTITY STRIP */}
      <section className="flex gap-0 overflow-hidden border border-border" style={{ height: "340px" }}>
        {[
          { src: "/gallery-2.jpg", label: "SHOWROOM" },
          { src: "/gallery-1.jpg", label: "COMUNIDAD" },
          { src: "/gallery-3.jpg", label: "ESTILO" },
        ].map(({ src, label }) => (
          <div key={src} className="flex-1 relative overflow-hidden group cursor-pointer border-r border-border last:border-r-0">
            <img
              src={src}
              alt={label}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors duration-500" />
            <div className="absolute bottom-3 left-3">
              <span className="text-white text-xs tracking-[0.3em]">{label}</span>
            </div>
          </div>
        ))}
      </section>

      {/* COMMUNITY CTA */}
      <section className="border border-border p-12 md:p-20 text-center flex flex-col items-center gap-6">
        <p className="text-xs tracking-[0.6em] text-muted-foreground">COMUNIDAD EXCLUSIVA</p>
        <h2 className="text-3xl md:text-5xl font-bold uppercase leading-tight">
          Acceso anticipado.<br />Colecciones exclusivas.<br />Solo para la comunidad.
        </h2>
        <p className="text-sm text-muted-foreground tracking-wide max-w-md leading-relaxed">
          Únete a nuestro grupo de WhatsApp y sé el primero en ver nuevas llegadas,
          acceder a piezas antes de que salgan al catálogo y recibir promociones
          que no publicamos en ningún lado.
        </p>
        <a
          href={WA_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 bg-foreground text-background px-12 py-4 text-xs tracking-[0.4em] uppercase font-bold hover:bg-muted-foreground transition-colors inline-flex items-center gap-3"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          UNIRME AHORA
        </a>
      </section>
    </div>
  );
}

/* ─── SHOP ─────────────────────────────────────────────────── */
function Shop() {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const { data: categories } = useGetCategories({ query: { staleTime: 0, queryKey: getGetCategoriesQueryKey() } });
  const { data: rawProducts, isLoading } = useListProducts(undefined, {
    query: { queryKey: getListProductsQueryKey(undefined), staleTime: 0, refetchOnMount: true },
  });

  const allProducts = rawProducts as unknown as Product[] | undefined;

  const filtered = allProducts?.filter((p) => {
    const catOk = !selectedCategory || p.category === selectedCategory;
    const sizeOk =
      !selectedSize ||
      p.sizes?.some((s) =>
        s.toLowerCase().replace(/\s+/g, "").includes(selectedSize.toLowerCase()),
      );
    return catOk && sizeOk;
  });

  const catList = (categories as unknown as string[] | undefined) ?? [];

  const grouped: { category: string; products: Product[] }[] = selectedCategory
    ? [{ category: selectedCategory, products: filtered ?? [] }]
    : catList
        .map((cat) => ({
          category: cat,
          products: (filtered ?? []).filter((p) => p.category === cat),
        }))
        .filter((g) => g.products.length > 0);

  const uncategorised = (filtered ?? []).filter(
    (p) => !catList.includes(p.category),
  );
  if (!selectedCategory && uncategorised.length > 0) {
    grouped.push({ category: "Otros", products: uncategorised });
  }

  const totalVisible = filtered?.length ?? 0;

  const scrollToCategory = (cat: string) => {
    const el = document.getElementById(`cat-${cat}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CATÁLOGO">
          CATÁLOGO
        </h1>
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground tracking-widest">
          {totalVisible} PIEZAS
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 mb-10">
        {/* CATEGORY */}
        <div>
          <p className="text-xs tracking-widest text-muted-foreground mb-2">COLECCIÓN</p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedCategory("")}
              className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
                !selectedCategory
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground"
              }`}
            >
              TODAS
            </button>
            {catList.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  if (selectedCategory === cat) {
                    setSelectedCategory("");
                  } else {
                    setSelectedCategory(cat);
                    setTimeout(() => scrollToCategory(cat), 80);
                  }
                }}
                className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
                  selectedCategory === cat
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* SIZE */}
        <div>
          <p className="text-xs tracking-widest text-muted-foreground mb-2">TALLA</p>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedSize("")}
              className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
                !selectedSize
                  ? "border-foreground bg-foreground text-background"
                  : "border-border hover:border-foreground"
              }`}
            >
              TODAS
            </button>
            {SIZES.map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size === selectedSize ? "" : size)}
                className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
                  selectedSize === size
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="border border-border aspect-[3/4] animate-pulse bg-card" />
          ))}
        </div>
      ) : totalVisible === 0 ? (
        <div className="border border-border p-16 text-center">
          <div className="text-muted-foreground text-xs tracking-widest">
            SIN PIEZAS
            {selectedSize ? ` EN TALLA ${selectedSize}` : ""}
            {selectedCategory ? ` / ${selectedCategory.toUpperCase()}` : ""}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-14">
          {grouped.map(({ category, products }) => (
            <section key={category} id={`cat-${category}`}>
              {/* Category header */}
              <div className="flex items-center gap-4 mb-6">
                <span className="text-xs tracking-[0.4em] text-muted-foreground uppercase">
                  {category}
                </span>
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground/50 tracking-widest">
                  {products.length}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {products.map((p) => (
                  <ProductCard key={p.id} p={p} size="sm" />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── SHOWROOM PAGE ────────────────────────────────────────── */
function ShowroomPage() {
  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-16">
      {/* HERO WITH REAL PHOTO */}
      <div className="relative overflow-hidden border border-border" style={{ minHeight: "520px" }}>
        <img
          src="/showroom.jpeg"
          alt="CREW Showroom"
          className="absolute inset-0 w-full h-full object-cover grayscale"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 p-10 md:p-16 flex flex-col justify-end h-full gap-4" style={{ minHeight: "520px" }}>
          <p className="text-xs tracking-[0.6em] text-white/60">CREW // PEREIRA — SHOWROOM PRIVADO</p>
          <h1 className="text-5xl md:text-7xl font-bold text-white leading-none uppercase tracking-tight">
            SHOWROOM
          </h1>
          <p className="text-2xl md:text-4xl font-bold text-white/80 italic">
            "La prenda es el mensaje."
          </p>
          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 bg-white text-black px-8 py-3 text-xs tracking-[0.4em] uppercase font-bold hover:bg-white/80 transition-colors self-start inline-flex items-center gap-2"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            AGENDAR VISITA
          </a>
        </div>
      </div>

      {/* GALLERY — identidad y comunidad */}
      <div className="flex flex-col gap-3">
        <p className="text-xs tracking-[0.5em] text-muted-foreground">LA COMUNIDAD</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="col-span-1 row-span-2 relative overflow-hidden border border-border group" style={{ aspectRatio: "3/4" }}>
            <img
              src="/gallery-2.jpg"
              alt="CREW Showroom interior"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors duration-500" />
          </div>
          <div className="relative overflow-hidden border border-border group" style={{ aspectRatio: "4/3" }}>
            <img
              src="/gallery-1.jpg"
              alt="CREW comunidad"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors duration-500" />
          </div>
          <div className="relative overflow-hidden border border-border group" style={{ aspectRatio: "4/3" }}>
            <img
              src="/gallery-3.jpg"
              alt="CREW estilo"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors duration-500" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground tracking-widest text-right">
          PEREIRA · COLOMBIA · SHOWROOM PRIVADO
        </p>
      </div>

      {/* THE EXPERIENCE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border border-border">
        {[
          {
            n: "I",
            title: "AGENDÁS TU VISITA",
            desc: "Escribinos al WhatsApp y coordinamos un espacio exclusivo para vos. Sin apuros, sin colas.",
          },
          {
            n: "II",
            title: "TE ASESORAMOS",
            desc: "Un asesor del equipo Crew te acompaña, te muestra las piezas disponibles y te ayuda a encontrar lo que buscás.",
          },
          {
            n: "III",
            title: "LLEVÁS LO TUYO",
            desc: "Pagás, te probás y salís con tu pieza. Sin intermediarios. Sin esperas. Experiencia completa.",
          },
        ].map(({ n, title, desc }, i, arr) => (
          <div
            key={n}
            className={`p-8 flex flex-col gap-4 ${i < arr.length - 1 ? "border-b md:border-b-0 md:border-r border-border" : ""}`}
          >
            <span className="text-2xl font-bold text-muted-foreground">{n}</span>
            <h3 className="text-xs font-bold tracking-widest uppercase">{title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>

      {/* WHY CREW */}
      <div className="border border-border p-10 md:p-14">
        <p className="text-xs tracking-[0.5em] text-muted-foreground mb-6">POR QUÉ CREW</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[
            { title: "PIEZAS QUE NO ESTÁN EN OTRO LADO", desc: "Curación estricta de marcas internacionales con stock limitado. Si lo ves en Crew, no lo encontrás en otro lugar de Colombia." },
            { title: "COMUNIDAD REAL", desc: "No somos un ecommerce anónimo. Somos un grupo de personas que aman la moda de calidad y se apoyan entre sí." },
            { title: "PRECIO JUSTO", desc: "Trabajamos directo con las fuentes. Sin markups inflados, sin intermediarios. El precio que ves es el precio real." },
            { title: "ATENCIÓN POST-VENTA", desc: "¿Problemas con tu pieza? Te respondemos. Nuestros clientes siempre tienen un canal directo con el equipo." },
          ].map(({ title, desc }) => (
            <div key={title}>
              <div className="text-xs font-bold tracking-widest uppercase mb-2">{title}</div>
              <div className="text-xs text-muted-foreground leading-relaxed">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="text-center flex flex-col items-center gap-6 border border-border p-12">
        <p className="text-xs tracking-[0.5em] text-muted-foreground">EMPECEMOS</p>
        <h2 className="text-2xl md:text-3xl font-bold uppercase">¿Listo para tu visita?</h2>
        <p className="text-xs text-muted-foreground tracking-wide leading-relaxed max-w-sm">
          Escribinos y en menos de 24 horas coordinamos tu visita al showroom o te atendemos por chat.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <a
            href={WA_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-foreground text-background px-10 py-4 text-xs tracking-[0.4em] uppercase font-bold hover:bg-muted-foreground transition-colors inline-flex items-center justify-center gap-3"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            ESCRIBIRNOS
          </a>
          <ScrambleCatalogButton href="/shop" label="VER CATÁLOGO" variant="light" />
        </div>
      </div>
    </div>
  );
}

/* ─── PRODUCT DETAIL ───────────────────────────────────────── */
/* helper — genera el link directo de WhatsApp con mensaje pre-armado */
function buildWaOrderLink(msg: string) {
  return `https://wa.me/${WA_SALES}?text=${encodeURIComponent(msg)}`;
}

function WaIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function ProductDetailView({ product }: { product: Product }) {
  const sessionId = useSession();
  const addToCart = useAddToCart();
  const qc = useQueryClient();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [added, setAdded] = useState(false);
  const [mainImg, setMainImg] = useState(0);
  const [sizeError, setSizeError] = useState(false);
  const addingRef = useRef(false);

  const allImages = [
    product.imageUrl,
    ...(product.images ?? []),
  ].filter((u): u is string => Boolean(u));

  const hasSizes = product.sizes && product.sizes.length > 0;
  const hasColors = product.colors && product.colors.length > 0;

  /* Mensaje WhatsApp pre-armado */
  const buildOrderMsg = () =>
    `Hola Crew, estoy interesado en esta merch ¿Como puedo adquirirla?`;

  const handleBuyWa = () => {
    if (hasSizes && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2500);
      return;
    }
    fetch("/api/events/purchase-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, sessionId: sessionId ?? undefined }),
    }).catch(() => {});
    window.open(buildWaOrderLink(buildOrderMsg()), "_blank");
  };

  const handleAdd = () => {
    if (!sessionId || addingRef.current) return;
    if (hasSizes && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2500);
      return;
    }
    addingRef.current = true;
    addToCart.mutate(
      {
        data: {
          sessionId,
          quantity: 1,
          size: selectedSize || undefined,
          color: selectedColor || undefined,
          price: Number(product.price),
          shopifyHandle: product.handle ?? undefined,
          productName: product.name,
          productImage: product.imageUrl ?? undefined,
        } as Parameters<typeof addToCart.mutate>[0]["data"],
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
          setAdded(true);
          addingRef.current = false;
          setTimeout(() => setAdded(false), 3000);
        },
        onError: () => {
          addingRef.current = false;
        },
      },
    );
  };

  const discount = product.originalPrice
    ? Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100)
    : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
      {/* ── IMÁGENES ── */}
      <div className="flex flex-col gap-3">
        <div className="border border-border overflow-hidden relative group">
          <div className="aspect-[3/4] bg-card flex items-center justify-center">
            {allImages[mainImg] ? (
              <img
                src={allImages[mainImg]}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="text-muted-foreground text-xs tracking-widest">[ SIN IMAGEN ]</div>
            )}
          </div>
          {discount > 0 && (
            <div className="absolute top-3 left-3 bg-white text-black text-xs font-bold px-2 py-1 tracking-widest">
              -{discount}%
            </div>
          )}
          {!product.inStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white text-xs tracking-[0.4em] border border-white/40 px-4 py-2">AGOTADO</span>
            </div>
          )}
        </div>
        {allImages.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {allImages.slice(0, 5).map((img, i) => (
              <button
                key={i}
                onClick={() => setMainImg(i)}
                className={`aspect-square border overflow-hidden transition-colors ${
                  mainImg === i ? "border-foreground" : "border-border hover:border-foreground"
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── DETALLES ── */}
      <div className="flex flex-col gap-6">
        {/* Categoría y nombre */}
        <div>
          <p className="text-xs tracking-[0.4em] text-muted-foreground mb-2">
            {product.category.toUpperCase()} — CREW SELECT SHOP
          </p>
          <h1 className="text-3xl md:text-4xl font-bold uppercase leading-tight">
            {product.name}
          </h1>
        </div>

        {/* Precio */}
        <div className="flex items-baseline gap-4 border-y border-border py-4">
          <span className="text-3xl font-black">
            ${Number(product.price).toLocaleString("es-CO")}
            <span className="text-sm font-normal text-muted-foreground ml-1">COP</span>
          </span>
          {product.originalPrice && (
            <span className="text-muted-foreground line-through text-base">
              ${Number(product.originalPrice).toLocaleString("es-CO")}
            </span>
          )}
          {discount > 0 && (
            <span className="text-xs font-bold text-green-400 tracking-widest">
              AHORRAS {discount}%
            </span>
          )}
        </div>

        {/* Stock visible */}
        {product.inStock && product.stockQuantity != null && product.stockQuantity > 0 && (
          <p className="text-xs tracking-widest text-green-400/80">
            {product.stockQuantity} UNIDADES DISPONIBLES
          </p>
        )}

        {/* Descripción */}
        {product.description && (
          <p className="text-sm text-muted-foreground leading-relaxed border-b border-border pb-4">
            {product.description}
          </p>
        )}

        {/* Tallas */}
        {hasSizes && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <p className={`text-xs tracking-widest ${sizeError ? "text-red-400" : "text-muted-foreground"}`}>
                {sizeError ? "⚠ SELECCIONÁ UNA TALLA PRIMERO" : "TALLA"}
              </p>
              {selectedSize && (
                <span className="text-xs tracking-widest text-foreground font-bold">{selectedSize} SELECCIONADA</span>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => { setSelectedSize(size); setSizeError(false); }}
                  className={`border px-5 py-2.5 text-xs tracking-widest uppercase font-bold transition-all duration-150 ${
                    selectedSize === size
                      ? "border-foreground bg-foreground text-background scale-105"
                      : sizeError
                      ? "border-red-400/50 hover:border-red-400"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Colores */}
        {hasColors && (
          <div>
            <p className="text-xs tracking-widest text-muted-foreground mb-2">COLOR</p>
            <div className="flex gap-2 flex-wrap">
              {product.colors.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`border px-4 py-2 text-xs tracking-widest uppercase transition-colors ${
                    selectedColor === color
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* CTAs */}
        {product.inStock ? (
          <div className="flex flex-col gap-3 pt-2">
            {/* Botón primario — COMPRAR POR WHATSAPP */}
            <button
              onClick={handleBuyWa}
              className="flex items-center justify-center gap-3 bg-[#25D366] text-white px-8 py-4 text-sm tracking-[0.3em] uppercase font-bold hover:bg-[#1ebe5d] transition-colors"
            >
              <WaIcon size={18} />
              COMPRAR AHORA
            </button>

            {/* Botón secundario — agregar al carrito */}
            {added ? (
              <Link
                href="/cart"
                className="bg-foreground text-background px-8 py-4 text-xs tracking-[0.3em] uppercase font-bold text-center transition-all flex items-center justify-center gap-3 hover:opacity-90"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                AÑADIDO — VER CARRITO →
              </Link>
            ) : (
              <button
                onClick={handleAdd}
                disabled={addToCart.isPending}
                className="border-2 border-foreground px-8 py-4 text-xs tracking-[0.3em] uppercase font-bold hover:bg-foreground hover:text-background transition-all disabled:opacity-50 flex items-center justify-center gap-3 group"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 01-8 0" />
                </svg>
                {addToCart.isPending ? "AGREGANDO..." : "AGREGAR AL CARRITO"}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-2">
            <div className="border border-border px-8 py-4 text-center text-xs tracking-widest text-muted-foreground">
              STOCK AGOTADO
            </div>
            <a
              href={buildWaOrderLink(`Hola! Me interesa *${product.name}* — ¿tienen stock disponible o cuándo vuelve?`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border border-white/20 px-8 py-3 text-xs tracking-widest text-muted-foreground hover:text-foreground hover:border-foreground transition-colors"
            >
              <WaIcon size={12} />
              AVISAME CUANDO HAYA STOCK
            </a>
          </div>
        )}

        {/* Garantías / trust */}
        <div className="border border-border/50 p-4 grid grid-cols-3 gap-3">
          {[
            { icon: "🔒", label: "PAGO SEGURO" },
            { icon: "📦", label: "ENVÍO A TODO COLOMBIA" },
            { icon: "💬", label: "ATENCIÓN DIRECTA" },
          ].map(({ icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-1 text-center">
              <span className="text-base">{icon}</span>
              <span className="text-[9px] tracking-widest text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>

        {/* Tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {product.tags.slice(0, 6).map((tag) => (
              <span key={tag} className="text-[9px] tracking-widest text-muted-foreground border border-border px-2 py-1 uppercase">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ProductDetail({ params }: { params: { handle: string } }) {
  const { data: product, isLoading } = useProductByHandle(params.handle);
  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-muted-foreground animate-pulse tracking-widest text-xs">CARGANDO...</div>
    </div>
  );
  if (!product) return (
    <div className="text-center py-20">
      <div className="text-muted-foreground tracking-widest text-xs">PIEZA NO ENCONTRADA</div>
    </div>
  );
  return <ProductDetailView product={product} />;
}

/* ─── CART ──────────────────────────────────────────────────── */
function CartPage() {
  const sessionId = useSession();
  const { data: cart, isLoading } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } },
  );
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const qc = useQueryClient();
  const invalidate = () =>
    qc.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground animate-pulse tracking-widest text-xs">CARGANDO...</div>
      </div>
    );
  }

  const items = cart?.items ?? [];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CARRITO">
          CARRITO
        </h1>
        <div className="flex-1 h-px bg-border" />
      </div>

      {items.length === 0 ? (
        <div className="border border-border p-16 text-center">
          <div className="text-muted-foreground text-xs tracking-widest mb-6">
            CARRITO VACÍO
          </div>
          <Link
            href="/shop"
            className="text-xs tracking-widest text-muted-foreground hover:text-foreground transition-colors"
          >
            VER CATÁLOGO &rsaquo;
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Items */}
          <div className="border border-border divide-y divide-border">
            {items.map((item) => {
              const stock = item.product?.stockQuantity;
              const lowStock = stock != null && stock > 0 && stock <= 3;
              const outOfStock = stock != null && stock === 0;
              return (
                <div key={item.id} className="flex items-start gap-4 p-4">
                  {/* Imagen */}
                  <div className="w-20 h-20 md:w-24 md:h-24 border border-border bg-card flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {item.product?.imageUrl ? (
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name ?? ""}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-muted-foreground text-xs">[ ]</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-sm uppercase tracking-wide leading-tight mb-1">
                      {item.product?.name ?? item.shopifyHandle ?? "PRODUCTO"}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 mb-2">
                      {item.size && (
                        <span className="text-[11px] text-muted-foreground tracking-widest uppercase">
                          TALLA: <span className="text-foreground font-bold">{item.size}</span>
                        </span>
                      )}
                      {item.color && (
                        <span className="text-[11px] text-muted-foreground tracking-widest uppercase">
                          COLOR: <span className="text-foreground font-bold">{item.color}</span>
                        </span>
                      )}
                    </div>

                    {/* Stock badge */}
                    {outOfStock && (
                      <div className="text-[10px] tracking-widest text-red-400 uppercase font-bold mb-2">
                        ⚠ AGOTADO
                      </div>
                    )}
                    {lowStock && !outOfStock && (
                      <div className="text-[10px] tracking-widest text-amber-400 uppercase font-bold mb-2">
                        ⚡ ÚLTIMO{stock === 1 ? "" : "S"} {stock} EN STOCK
                      </div>
                    )}

                    {/* Controles cantidad + precio */}
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center gap-1 border border-border">
                        <button
                          onClick={() =>
                            updateItem.mutate(
                              { itemId: item.id, data: { quantity: Math.max(1, item.quantity - 1) } },
                              { onSuccess: invalidate },
                            )
                          }
                          className="w-8 h-8 flex items-center justify-center hover:bg-foreground hover:text-background transition-colors text-sm font-bold"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                        <button
                          onClick={() => {
                            const maxQty = stock != null ? Math.min(item.quantity + 1, stock) : item.quantity + 1;
                            updateItem.mutate(
                              { itemId: item.id, data: { quantity: maxQty } },
                              { onSuccess: invalidate },
                            );
                          }}
                          disabled={stock != null && item.quantity >= stock}
                          className="w-8 h-8 flex items-center justify-center hover:bg-foreground hover:text-background transition-colors text-sm font-bold disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                      <div className="text-sm font-black">
                        ${(Number(item.price) * item.quantity).toLocaleString("es-CO")}
                        <span className="text-[10px] font-normal text-muted-foreground ml-1">COP</span>
                      </div>
                      {item.quantity > 1 && (
                        <div className="text-[10px] text-muted-foreground">
                          ${Number(item.price).toLocaleString("es-CO")} c/u
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Eliminar */}
                  <button
                    onClick={() => removeItem.mutate({ itemId: item.id }, { onSuccess: invalidate })}
                    className="text-muted-foreground hover:text-red-400 transition-colors text-xs tracking-widest mt-1 flex-shrink-0"
                    title="Eliminar"
                  >
                    [×]
                  </button>
                </div>
              );
            })}
          </div>

          {/* Total */}
          <div className="border border-border p-5 flex justify-between items-center bg-card">
            <div>
              <div className="text-xs tracking-[0.3em] text-muted-foreground uppercase mb-1">TOTAL DEL PEDIDO</div>
              <div className="text-[11px] text-muted-foreground">
                {items.length === 1 ? "1 producto" : `${items.length} productos`}
                {" · "}{items.reduce((s, i) => s + i.quantity, 0)} unidades
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black">
                ${Number(cart?.total ?? 0).toLocaleString("es-CO")}
              </div>
              <div className="text-[10px] text-muted-foreground tracking-widest">COP</div>
            </div>
          </div>

          {/* WhatsApp CTA */}
          <a
            href={buildWaOrderLink("Hola Crew, estoy interesado en esta merch ¿Como puedo adquirirla?")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-3 bg-[#25D366] text-white px-8 py-5 text-sm tracking-[0.25em] uppercase font-bold hover:bg-[#1ebe5d] transition-colors"
          >
            <WaIcon size={20} />
            COMPRAR PRODUCTOS
          </a>

          <div className="flex items-center justify-between">
            <Link
              href="/shop"
              className="text-xs tracking-[0.3em] uppercase text-muted-foreground hover:text-foreground transition-colors py-2"
            >
              ← SEGUIR COMPRANDO
            </Link>
            <button
              onClick={async () => {
                if (!sessionId) return;
                await fetch(`${BASE}/api/cart?sessionId=${encodeURIComponent(sessionId)}`, { method: "DELETE" });
                qc.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
              }}
              className="text-xs tracking-[0.3em] uppercase text-muted-foreground/50 hover:text-red-400 transition-colors py-2"
            >
              LIMPIAR CARRITO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── CHECKOUT ─────────────────────────────────────────────── */
function CheckoutPage() {
  const sessionId = useSession();
  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } },
  );
  const createOrder = useCreateOrder();
  const createPreference = useCreatePaymentPreference();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"form" | "payment" | "processing">("form");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [preferenceId, setPreferenceId] = useState<string>("");
  const [mpReady, setMpReady] = useState(false);
  const [form, setForm] = useState({ name: "", email: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (document.getElementById("mp-sdk-script")) {
      setMpReady(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "mp-sdk-script";
    script.src = "https://sdk.mercadopago.com/js/v2";
    script.onload = () => setMpReady(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!mpReady || !preferenceId || step !== "payment") return;
    const pubKey = import.meta.env.VITE_MP_PUBLIC_KEY;
    if (!pubKey) return;
    const initBrick = async () => {
      // @ts-expect-error loaded via script
      const mp = new window.MercadoPago(pubKey, { locale: "es-AR" });
      try {
        await mp.bricks().create("wallet", "mp-wallet-container", {
          initialization: { preferenceId },
          callbacks: {
            onReady: () => {},
            onError: () => setError("Error al cargar el módulo de pago."),
          },
        });
      } catch (e) {
        console.error(e);
      }
    };
    initBrick();
  }, [mpReady, preferenceId, step]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError("Por favor completá todos los campos.");
      return;
    }
    if (!cart?.items.length) {
      setError("Tu carrito está vacío.");
      return;
    }
    setError("");
    setStep("processing");
    try {
      const order = await new Promise<{ id: number }>((resolve, reject) => {
        createOrder.mutate(
          {
            data: {
              sessionId,
              customerName: form.name,
              customerEmail: form.email,
              total: Number(cart.total),
              items: cart.items.map((item) => ({
                productId: item.product?.id ?? 0,
                shopifyHandle: item.shopifyHandle ?? undefined,
                quantity: item.quantity,
                price: Number(item.price),
                size: item.size ?? undefined,
                color: item.color ?? undefined,
              })),
            },
          },
          {
            onSuccess: (d) => resolve(d as { id: number }),
            onError: reject,
          },
        );
      });
      setOrderId(order.id);
      const backBase = window.location.origin;
      await new Promise<void>((resolve, reject) => {
        createPreference.mutate(
          {
            data: {
              orderId: order.id,
              payerEmail: form.email,
              items: cart.items.map((item) => ({
                title: item.product?.name ?? item.shopifyHandle ?? "Producto",
                quantity: item.quantity,
                unit_price: Number(item.price),
                currency_id: "ARS",
              })),
              backUrls: {
                success: `${backBase}/order-success?orderId=${order.id}`,
                failure: `${backBase}/checkout`,
                pending: `${backBase}/order-success?orderId=${order.id}`,
              },
            },
          },
          {
            onSuccess: (d) => {
              setPreferenceId((d as { id: string }).id);
              setStep("payment");
              resolve();
            },
            onError: reject,
          },
        );
      });
    } catch {
      setError("Error al procesar el pedido. Intentá de nuevo.");
      setStep("form");
    }
  };

  const items = cart?.items ?? [];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CHECKOUT">
          PAGO SEGURO
        </h1>
        <div className="flex-1 h-px bg-border" />
      </div>

      {items.length > 0 && (
        <div className="border border-border p-4 mb-6">
          <p className="text-xs tracking-widest text-muted-foreground mb-3">RESUMEN DEL PEDIDO</p>
          {items.map((item) => (
            <div
              key={item.id}
              className="flex justify-between text-xs py-1 border-b border-border last:border-0"
            >
              <span>
                {item.product?.name ?? item.shopifyHandle ?? "Item"} x{item.quantity}
              </span>
              <span>${(Number(item.price) * item.quantity).toLocaleString("es-CO")}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm font-bold mt-2 pt-2">
            <span>TOTAL</span>
            <span>${Number(cart?.total ?? 0).toLocaleString("es-CO")}</span>
          </div>
        </div>
      )}

      {step === "form" && (
        <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-muted-foreground">NOMBRE COMPLETO</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="bg-card border border-border p-3 text-sm font-mono focus:outline-none focus:border-foreground transition-colors"
              placeholder="Juan Pérez"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-muted-foreground">EMAIL</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="bg-card border border-border p-3 text-sm font-mono focus:outline-none focus:border-foreground transition-colors"
              placeholder="vos@crew.com"
            />
          </div>
          {error && (
            <div className="text-destructive text-xs tracking-widest border border-destructive p-3">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={!cart?.items.length}
            className="border border-foreground px-8 py-4 text-xs tracking-[0.3em] uppercase font-bold hover:bg-foreground hover:text-background transition-colors disabled:opacity-40"
          >
            [ CONTINUAR AL PAGO ]
          </button>
        </form>
      )}

      {step === "processing" && (
        <div className="border border-border p-12 text-center">
          <div className="text-muted-foreground text-xs tracking-[0.4em] animate-pulse mb-4">
            PROCESANDO PEDIDO...
          </div>
          {orderId && (
            <div className="text-xs text-muted-foreground">PEDIDO #{orderId}</div>
          )}
        </div>
      )}

      {step === "payment" && (
        <div>
          <div className="text-xs tracking-widest text-muted-foreground mb-4">
            GATEWAY MERCADOPAGO — CONEXIÓN SEGURA
          </div>
          <div className="border border-border p-4 bg-white">
            <div id="mp-wallet-container" />
          </div>
          {error && (
            <div className="text-destructive text-xs tracking-widest border border-destructive p-3 mt-4">
              {error}
            </div>
          )}
          <button
            onClick={() => setStep("form")}
            className="text-xs text-muted-foreground tracking-widest hover:text-foreground transition-colors mt-4"
          >
            &lsaquo; VOLVER
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── ORDER SUCCESS ────────────────────────────────────────── */
function OrderSuccess() {
  return (
    <div className="text-center py-20 flex flex-col items-center gap-6">
      <p className="text-xs tracking-[0.5em] text-muted-foreground">ESTADO DEL PEDIDO</p>
      <h1 className="glitch-text text-5xl md:text-7xl font-bold" data-text="CONFIRMADO">
        CONFIRMADO
      </h1>
      <p className="text-sm text-muted-foreground tracking-widest max-w-sm leading-relaxed">
        Tu pedido fue registrado. Te llegará una confirmación a tu email y podés
        seguir el estado por WhatsApp.
      </p>
      <div className="flex gap-4 mt-4 flex-wrap justify-center">
        <a
          href={WA_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-foreground text-background px-8 py-3 text-xs tracking-widest uppercase font-bold hover:bg-muted-foreground transition-colors"
        >
          CONSULTAR POR WHATSAPP
        </a>
        <Link
          href="/"
          className="border border-border px-8 py-3 text-xs tracking-widest uppercase text-muted-foreground hover:border-foreground hover:text-foreground transition-colors"
        >
          IR AL INICIO
        </Link>
      </div>
    </div>
  );
}

/* ─── APP ───────────────────────────────────────────────────── */
function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAdminAuth();
  if (loading) return <div className="min-h-screen bg-black" />;
  if (!isAuthenticated) return <Redirect to="/admin/login" />;
  return <>{children}</>;
}

function RouterContent() {
  return (
    <Switch>
      {/* ADMIN ROUTES — own layout, no public wrapper */}
      {/* /admin/login is handled directly in App, outside this router tree */}
      <Route path="/admin/products/new">
        <AdminGuard><AdminProductForm /></AdminGuard>
      </Route>
      <Route path="/admin/products/:id">
        <AdminGuard><AdminProductForm /></AdminGuard>
      </Route>
      <Route path="/admin/products">
        <AdminGuard><AdminProducts /></AdminGuard>
      </Route>
      <Route path="/admin/orders">
        <AdminGuard><AdminOrders /></AdminGuard>
      </Route>
      <Route path="/admin">
        <AdminGuard><AdminDashboard /></AdminGuard>
      </Route>

      {/* PUBLIC STORE */}
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/shop" component={Shop} />
            <Route path="/showroom" component={ShowroomPage} />
            <Route path="/product/:handle" component={ProductDetail} />
            <Route path="/product-id/:id" component={ProductDetailById} />
            <Route path="/cart" component={CartPage} />
            <Route path="/checkout" component={CheckoutPage} />
            <Route path="/order-success" component={OrderSuccess} />
            <Route>
              <div className="text-center py-20">
                <div className="text-4xl font-bold mb-4 glitch-text" data-text="404">404</div>
                <div className="text-muted-foreground text-xs tracking-widest">PÁGINA NO ENCONTRADA</div>
                <Link href="/" className="mt-6 inline-block text-xs tracking-widest text-muted-foreground hover:text-foreground transition-colors">
                  VOLVER AL INICIO &rsaquo;
                </Link>
              </div>
            </Route>
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const rawPath = window.location.pathname;
  const path = base ? rawPath.replace(base, "") || "/" : rawPath;
  const isLogin = path === "/admin/login" || path === "/admin/login/";
  const isAdmin = path.startsWith("/admin");

  // useState must be called unconditionally (Rules of Hooks)
  const [booting, setBooting] = useState(
    () => !isAdmin && !sessionStorage.getItem("crew_booted")
  );

  // ── Audio ──────────────────────────────────────────────
  // Only play once per browser session — never repeat on refresh
  const audioAlreadyPlayed = !isAdmin && !isLogin && !!sessionStorage.getItem("crew_audio_played");
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isAdmin || isLogin || audioAlreadyPlayed) return;
    const audio = new Audio(`${import.meta.env.BASE_URL}intro.mp3`);
    audio.loop = false;
    audio.volume = 0.65;
    audioRef.current = audio;
    audio.addEventListener("ended", () => {
      setAudioPlaying(false);
      sessionStorage.setItem("crew_audio_played", "1");
      // Signal MusicPlayer to unmute the background voice/music
      document.dispatchEvent(new CustomEvent("crew:intro-ended"));
    });
    audio.play().then(() => {
      setAudioPlaying(true);
      sessionStorage.setItem("crew_audio_played", "1");
    }).catch(() => {});
    return () => { audio.pause(); audioRef.current = null; };
  }, []);

  // Unlock on first click if autoplay was blocked — but only if not already played
  useEffect(() => {
    if (isAdmin || isLogin || audioPlaying || audioAlreadyPlayed) return;
    const unlock = () => {
      audioRef.current?.play().then(() => {
        setAudioPlaying(true);
        sessionStorage.setItem("crew_audio_played", "1");
      }).catch(() => {});
    };
    document.addEventListener("click", unlock, { once: true });
    return () => document.removeEventListener("click", unlock);
  }, [audioPlaying]);

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !audioRef.current.muted;
      setAudioMuted((m) => !m);
    }
  };

  const activateAudio = () => {
    if (audioAlreadyPlayed) return;
    audioRef.current?.play().then(() => {
      setAudioPlaying(true);
      sessionStorage.setItem("crew_audio_played", "1");
    }).catch(() => {});
  };

  // Render login completely isolated — no router, no context, no shared state.
  // This prevents any re-render from the component tree causing input focus loss.
  if (isLogin) {
    return <AdminLogin />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={base}>
          {!isAdmin && !audioAlreadyPlayed && (
            <AudioBanner
              playing={audioPlaying}
              muted={audioMuted}
              onActivate={activateAudio}
              onToggle={toggleMute}
            />
          )}
          {booting && (
            <BootScreen
              onDone={() => {
                sessionStorage.setItem("crew_booted", "1");
                setBooting(false);
              }}
            />
          )}
          <RouterContent />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
