import { useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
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
  getListProductsQueryKey,
} from "@workspace/api-client-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 60000 } },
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

/* ─── BOOT SCREEN ─────────────────────────────────────────── */
function BootScreen({ onDone }: { onDone: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const bootLines = [
    "CREW BROADCAST SYSTEM v1.0",
    "INITIALIZING CRT MODULE...",
    "CHECKING SIGNAL INTEGRITY...",
    "TUNING FREQUENCY: 808 MHz",
    "LOADING CATALOG...",
    "AUTHENTICATION: ANONYMOUS",
    "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 100%",
    "SIGNAL LOCKED.",
    "WELCOME TO CREW //",
  ];

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      if (i < bootLines.length) {
        setLines((prev) => [...prev, bootLines[i]]);
        i++;
      } else {
        clearInterval(interval);
        setTimeout(onDone, 600);
      }
    }, 240);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="boot-overlay">
      <div className="static-fade w-full h-full absolute inset-0 opacity-20" />
      <div className="relative z-10 font-mono text-sm md:text-base w-full max-w-xl px-8">
        {lines.map((line, i) => (
          <div key={i} className="mb-1" style={{ color: "hsl(120, 100%, 50%)" }}>
            &gt; {line}
          </div>
        ))}
        {lines.length < bootLines.length && <span className="animate-pulse">_</span>}
      </div>
    </div>
  );
}

/* ─── PRODUCT CARD ─────────────────────────────────────────── */
function ProductCard({ p, size = "md" }: { p: Product; size?: "sm" | "md" }) {
  const href = p.handle ? `/product/${p.handle}` : `/product-id/${p.id}`;
  return (
    <Link
      href={href}
      className="product-card block border border-border hover:border-primary transition-all duration-300 group glitch-hover"
    >
      <div className="aspect-[3/4] bg-card border-b border-border relative overflow-hidden flex items-center justify-center">
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs tracking-widest">
            <span className="static-fade">[ NO SIGNAL ]</span>
          </div>
        )}
        <div className="absolute top-2 right-2 text-xs border border-primary px-2 py-1 bg-black/80 uppercase">
          {p.category}
        </div>
        {!p.inStock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="text-xs tracking-widest text-destructive border border-destructive px-3 py-1">
              SOLD OUT
            </span>
          </div>
        )}
      </div>
      <div className={`${size === "sm" ? "p-3" : "p-4"} flex justify-between items-start gap-2`}>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-xs uppercase tracking-wide truncate">{p.name}</div>
          {size === "md" && p.tags && p.tags.length > 0 && (
            <div className="text-xs text-muted-foreground mt-1 truncate">
              {p.tags.slice(0, 2).join(" / ").toUpperCase()}
            </div>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          {p.originalPrice && (
            <div className="text-xs text-muted-foreground line-through">
              ${Number(p.originalPrice).toLocaleString()}
            </div>
          )}
          <div className="font-bold text-primary text-xs">
            ${Number(p.price).toLocaleString()}
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ─── HOME ─────────────────────────────────────────────────── */
function Home() {
  const { data: featured, isLoading } = useGetFeaturedProducts({
    query: { queryKey: getGetFeaturedProductsQueryKey() },
  });
  const { data: stats } = useGetStoreStats();

  return (
    <div className="flex flex-col gap-16">
      {/* HERO */}
      <section className="min-h-[70vh] flex flex-col items-center justify-center text-center gap-6 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-green-900/5 to-transparent pointer-events-none" />
        <p className="text-xs tracking-[0.5em] text-muted-foreground">NOW BROADCASTING</p>
        <h1 className="glitch-text text-5xl md:text-8xl font-bold tracking-tighter" data-text="CREW">
          CREW
        </h1>
        <p className="text-sm tracking-[0.3em] text-muted-foreground max-w-sm">
          UNDERGROUND TRANSMISSIONS FROM THE STREETS
        </p>
        <div className="flex gap-4 mt-4">
          <Link
            href="/shop"
            className="border border-primary px-8 py-3 text-sm tracking-widest uppercase hover:bg-primary hover:text-black transition-colors"
          >
            [ ENTER CATALOG ]
          </Link>
        </div>
        {stats && (
          <div className="flex gap-8 mt-8 text-xs text-muted-foreground tracking-widest flex-wrap justify-center">
            <span>{stats.totalProducts} PIECES</span>
            <span>//</span>
            <span>{stats.categories} COLLECTIONS</span>
            <span>//</span>
            <span>{stats.featuredCount} FEATURED</span>
          </div>
        )}
      </section>

      {/* LATEST DROPS */}
      <section>
        <div className="flex items-center gap-4 mb-8">
          <h2 className="text-xs tracking-[0.5em] text-muted-foreground uppercase">LATEST DROPS</h2>
          <div className="flex-1 h-px bg-border" />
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
        <div className="mt-8 text-center">
          <Link
            href="/shop"
            className="text-xs tracking-[0.4em] text-muted-foreground hover:text-foreground transition-colors uppercase"
          >
            VIEW ALL TRANSMISSIONS &rsaquo;
          </Link>
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="border border-border p-8 md:p-16 text-center">
        <p className="text-xs tracking-[0.4em] text-muted-foreground mb-4">SIGNAL // MESSAGE</p>
        <blockquote className="text-lg md:text-2xl leading-relaxed text-muted-foreground max-w-2xl mx-auto">
          We transmit from the underground. No algorithms, no trends, no noise. Just Crew.
        </blockquote>
      </section>
    </div>
  );
}

/* ─── SHOP ─────────────────────────────────────────────────── */
function Shop() {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const { data: categories } = useGetCategories();
  const { data: products, isLoading } = useListProducts(
    selectedCategory ? { category: selectedCategory } : undefined,
    { query: { queryKey: getListProductsQueryKey(selectedCategory ? { category: selectedCategory } : undefined) } },
  );

  return (
    <div>
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CATALOG">CATALOG</h1>
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground tracking-widest">
          {(products as unknown as Product[] | undefined)?.length ?? 0} PIECES
        </span>
      </div>

      {/* CATEGORY FILTER */}
      <div className="flex gap-2 flex-wrap mb-8">
        <button
          onClick={() => setSelectedCategory("")}
          className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
            !selectedCategory ? "border-primary bg-primary text-black" : "border-border hover:border-primary"
          }`}
        >
          ALL
        </button>
        {(categories as unknown as string[] | undefined)?.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat === selectedCategory ? "" : cat)}
            className={`text-xs px-4 py-2 border tracking-widest uppercase transition-colors ${
              selectedCategory === cat ? "border-primary bg-primary text-black" : "border-border hover:border-primary"
            }`}
          >
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="border border-border aspect-[3/4] animate-pulse bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(products as unknown as Product[] | undefined)?.map((p) => (
            <ProductCard key={p.id} p={p} size="sm" />
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── PRODUCT DETAIL ───────────────────────────────────────── */
function ProductDetail({ params }: { params: { handle: string } }) {
  const { data: product, isLoading } = useProductByHandle(params.handle);
  const sessionId = useSession();
  const addToCart = useAddToCart();
  const qc = useQueryClient();
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [added, setAdded] = useState(false);
  const [, setLocation] = useLocation();
  const [mainImg, setMainImg] = useState(0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground animate-pulse tracking-widest">LOADING SIGNAL...</div>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="text-center py-20">
        <div className="text-destructive tracking-widest">SIGNAL NOT FOUND</div>
      </div>
    );
  }

  const allImages = product.images && product.images.length > 0
    ? product.images
    : product.imageUrl
    ? [product.imageUrl]
    : [];

  const handleAdd = () => {
    if (!sessionId) return;
    addToCart.mutate(
      {
        data: {
          sessionId,
          productId: product.id,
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
          setTimeout(() => setAdded(false), 2000);
        },
      },
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
      {/* IMAGES */}
      <div className="flex flex-col gap-3">
        <div className="border border-border product-card overflow-hidden">
          <div className="aspect-[3/4] bg-card flex items-center justify-center">
            {allImages[mainImg] ? (
              <img
                src={allImages[mainImg]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-muted-foreground text-xs tracking-widest">[ NO SIGNAL ]</div>
            )}
          </div>
        </div>
        {allImages.length > 1 && (
          <div className="grid grid-cols-5 gap-2">
            {allImages.slice(0, 5).map((img, i) => (
              <button
                key={i}
                onClick={() => setMainImg(i)}
                className={`aspect-square border overflow-hidden transition-colors ${
                  mainImg === i ? "border-primary" : "border-border hover:border-primary"
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* DETAILS */}
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-xs tracking-[0.4em] text-muted-foreground mb-2">
            {product.category.toUpperCase()} // CREW
          </p>
          <h1 className="glitch-text text-3xl md:text-4xl font-bold uppercase" data-text={product.name}>
            {product.name}
          </h1>
        </div>

        <div className="flex items-baseline gap-4">
          <span className="text-2xl font-bold text-primary">${Number(product.price).toLocaleString()}</span>
          {product.originalPrice && (
            <span className="text-muted-foreground line-through text-sm">
              ${Number(product.originalPrice).toLocaleString()}
            </span>
          )}
        </div>

        {product.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
        )}

        {/* SIZES */}
        {product.sizes && product.sizes.length > 0 && (
          <div>
            <p className="text-xs tracking-widest text-muted-foreground mb-2">SIZE / TALLA</p>
            <div className="flex gap-2 flex-wrap">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`border px-4 py-2 text-xs tracking-widest uppercase transition-colors ${
                    selectedSize === size
                      ? "border-primary bg-primary text-black"
                      : "border-border hover:border-primary"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* COLORS */}
        {product.colors && product.colors.length > 0 && (
          <div>
            <p className="text-xs tracking-widest text-muted-foreground mb-2">COLOR</p>
            <div className="flex gap-2 flex-wrap">
              {product.colors.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`border px-4 py-2 text-xs tracking-widest uppercase transition-colors ${
                    selectedColor === color
                      ? "border-primary bg-primary text-black"
                      : "border-border hover:border-primary"
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        )}

        {product.inStock ? (
          <button
            onClick={handleAdd}
            disabled={addToCart.isPending}
            className="border border-primary px-8 py-4 text-sm tracking-[0.3em] uppercase font-bold hover:bg-primary hover:text-black transition-colors disabled:opacity-50"
          >
            {added ? "[ TRANSMITTED ]" : addToCart.isPending ? "[ SENDING... ]" : "[ ADD TO CART ]"}
          </button>
        ) : (
          <div className="border border-destructive px-8 py-4 text-center text-xs tracking-widest text-destructive">
            SIGNAL LOST — SOLD OUT
          </div>
        )}

        <button
          onClick={() => setLocation("/cart")}
          className="text-xs text-muted-foreground tracking-widest hover:text-foreground transition-colors text-left"
        >
          VIEW CART &rsaquo;
        </button>

        {product.tags && product.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap pt-4 border-t border-border">
            {product.tags.map((tag) => (
              <span key={tag} className="text-xs text-muted-foreground border border-border px-2 py-1">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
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
  const invalidate = () => qc.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground animate-pulse tracking-widest">LOADING CART...</div>
      </div>
    );
  }

  const items = cart?.items ?? [];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CART">TRANSMISSION CART</h1>
        <div className="flex-1 h-px bg-border" />
      </div>

      {items.length === 0 ? (
        <div className="border border-border p-16 text-center">
          <div className="text-muted-foreground text-xs tracking-widest mb-6">NO SIGNAL DETECTED</div>
          <Link href="/shop" className="text-xs tracking-widest hover:text-foreground text-muted-foreground transition-colors">
            BROWSE CATALOG &rsaquo;
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="border border-border">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`flex items-center gap-4 p-4 ${idx < items.length - 1 ? "border-b border-border" : ""}`}
              >
                <div className="w-16 h-16 border border-border bg-card flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {item.product?.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-muted-foreground text-xs">[ ]</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs uppercase tracking-wide truncate">
                    {item.product?.name ?? `ITEM #${item.productId}`}
                  </div>
                  {item.size && <div className="text-xs text-muted-foreground">SIZE: {item.size}</div>}
                  {item.color && <div className="text-xs text-muted-foreground">COLOR: {item.color}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateItem.mutate({ itemId: item.id, data: { quantity: Math.max(1, item.quantity - 1) } }, { onSuccess: invalidate })}
                    className="border border-border w-6 h-6 flex items-center justify-center hover:border-primary text-xs"
                  >-</button>
                  <span className="w-6 text-center text-xs">{item.quantity}</span>
                  <button
                    onClick={() => updateItem.mutate({ itemId: item.id, data: { quantity: item.quantity + 1 } }, { onSuccess: invalidate })}
                    className="border border-border w-6 h-6 flex items-center justify-center hover:border-primary text-xs"
                  >+</button>
                </div>
                <div className="text-xs font-bold text-primary w-20 text-right">
                  ${(Number(item.price) * item.quantity).toLocaleString()}
                </div>
                <button
                  onClick={() => removeItem.mutate({ itemId: item.id }, { onSuccess: invalidate })}
                  className="text-muted-foreground hover:text-destructive transition-colors text-xs ml-2"
                >[X]</button>
              </div>
            ))}
          </div>
          <div className="border border-border p-4 flex justify-between items-center">
            <span className="text-xs tracking-widest text-muted-foreground">TOTAL TRANSMISSION</span>
            <span className="text-xl font-bold text-primary">${Number(cart?.total ?? 0).toLocaleString()}</span>
          </div>
          <Link
            href="/checkout"
            className="border border-primary px-8 py-4 text-center text-sm tracking-[0.3em] uppercase font-bold hover:bg-primary hover:text-black transition-colors"
          >
            [ INITIATE CHECKOUT ]
          </Link>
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
    if (document.getElementById("mp-sdk-script")) { setMpReady(true); return; }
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
          callbacks: { onReady: () => {}, onError: () => setError("Error al cargar el pago.") },
        });
      } catch (e) { console.error(e); }
    };
    initBrick();
  }, [mpReady, preferenceId, step]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) { setError("Completa todos los campos."); return; }
    if (!cart?.items.length) { setError("El carrito está vacío."); return; }
    setError(""); setStep("processing");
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
                productId: item.productId,
                quantity: item.quantity,
                price: Number(item.price),
                size: item.size ?? undefined,
                color: item.color ?? undefined,
              })),
            },
          },
          { onSuccess: (d) => resolve(d as { id: number }), onError: reject },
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
                title: item.product?.name ?? `Producto ${item.productId}`,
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
            onSuccess: (d) => { setPreferenceId((d as { id: string }).id); setStep("payment"); resolve(); },
            onError: reject,
          },
        );
      });
    } catch { setError("Error al procesar el pedido. Intenta de nuevo."); setStep("form"); }
  };

  const items = cart?.items ?? [];

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <h1 className="glitch-text text-3xl font-bold" data-text="CHECKOUT">SECURE CHANNEL</h1>
        <div className="flex-1 h-px bg-border" />
      </div>

      {items.length > 0 && (
        <div className="border border-border p-4 mb-6">
          <p className="text-xs tracking-widest text-muted-foreground mb-3">ORDER SUMMARY</p>
          {items.map((item) => (
            <div key={item.id} className="flex justify-between text-xs py-1 border-b border-border last:border-0">
              <span>{item.product?.name ?? `Item ${item.productId}`} x{item.quantity}</span>
              <span className="text-primary">${(Number(item.price) * item.quantity).toLocaleString()}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm font-bold mt-2 pt-2">
            <span>TOTAL</span>
            <span className="text-primary">${Number(cart?.total ?? 0).toLocaleString()}</span>
          </div>
        </div>
      )}

      {step === "form" && (
        <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-muted-foreground">NOMBRE COMPLETO</label>
            <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="bg-card border border-border p-3 text-sm font-mono focus:outline-none focus:border-primary transition-colors"
              placeholder="John Doe" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-muted-foreground">EMAIL</label>
            <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="bg-card border border-border p-3 text-sm font-mono focus:outline-none focus:border-primary transition-colors"
              placeholder="you@crew.com" />
          </div>
          {error && <div className="text-destructive text-xs tracking-widest border border-destructive p-3">{error}</div>}
          <button type="submit" disabled={!cart?.items.length}
            className="border border-primary px-8 py-4 text-sm tracking-[0.3em] uppercase font-bold hover:bg-primary hover:text-black transition-colors disabled:opacity-40">
            [ CONTINUE TO PAYMENT ]
          </button>
        </form>
      )}

      {step === "processing" && (
        <div className="border border-border p-12 text-center">
          <div className="text-muted-foreground text-xs tracking-[0.4em] animate-pulse mb-4">ESTABLISHING SECURE CONNECTION...</div>
          <div className="text-xs text-muted-foreground">ORDER ID: {orderId}</div>
        </div>
      )}

      {step === "payment" && (
        <div>
          <div className="text-xs tracking-widest text-muted-foreground mb-4">MERCADOPAGO SECURE GATEWAY</div>
          <div className="border border-border p-4 bg-white"><div id="mp-wallet-container" /></div>
          {error && <div className="text-destructive text-xs tracking-widest border border-destructive p-3 mt-4">{error}</div>}
          <button onClick={() => setStep("form")} className="text-xs text-muted-foreground tracking-widest hover:text-foreground transition-colors mt-4">
            &lsaquo; BACK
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
      <p className="text-xs tracking-[0.5em] text-muted-foreground">TRANSMISSION STATUS</p>
      <h1 className="glitch-text text-4xl md:text-6xl font-bold" data-text="RECEIVED">RECEIVED</h1>
      <p className="text-sm text-muted-foreground tracking-widest max-w-sm">
        Your order has been logged in the mainframe. A confirmation will be transmitted to your channel.
      </p>
      <Link href="/" className="mt-4 border border-border px-8 py-3 text-xs tracking-widest uppercase hover:border-primary transition-colors">
        RETURN TO BROADCAST
      </Link>
    </div>
  );
}

/* ─── APP ───────────────────────────────────────────────────── */
function RouterContent() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/shop" component={Shop} />
        <Route path="/product/:handle" component={ProductDetail} />
        <Route path="/cart" component={CartPage} />
        <Route path="/checkout" component={CheckoutPage} />
        <Route path="/order-success" component={OrderSuccess} />
        <Route>
          <div className="text-center py-20">
            <div className="text-destructive text-4xl font-bold mb-4 glitch-text" data-text="404">404</div>
            <div className="text-muted-foreground text-xs tracking-widest">SIGNAL NOT FOUND</div>
          </div>
        </Route>
      </Switch>
    </Layout>
  );
}

function App() {
  const [booting, setBooting] = useState(() => !sessionStorage.getItem("crew_booted"));
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          {booting && <BootScreen onDone={() => { sessionStorage.setItem("crew_booted", "1"); setBooting(false); }} />}
          <RouterContent />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
