import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useSession } from "@/hooks/use-session";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { MusicPlayer } from "@/components/music-player";

const WA_LINK = "https://chat.whatsapp.com/FoiJu9ne2cQ2WuVYKPrIY1";

function WhatsAppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function CartBagIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const sessionId = useSession();
  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } },
  );
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const itemCount = cart?.itemCount ?? 0;
  const cartItems = cart?.items ?? [];

  return (
    <div className="min-h-screen w-full relative">
      <div className="crt-scanlines" />
      <div className="crt-vignette" />
      <div className="crt-noise" />

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/98 backdrop-blur-sm px-6 py-4 flex justify-between items-center">
        <Link href="/" data-testid="link-logo" className="flex items-center">
          <img src="/logo.jpg" alt="CREW" className="h-10 w-auto" />
        </Link>

        <nav className="hidden md:flex gap-8 text-xs tracking-[0.25em]" data-testid="nav-desktop">
          {[
            { href: "/", label: "HOME" },
            { href: "/shop", label: "CATÁLOGO" },
            { href: "/showroom", label: "SHOWROOM" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`uppercase transition-colors ${
                location === href
                  ? "text-foreground border-b border-foreground pb-0.5"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`link-nav-${href.replace("/", "") || "home"}`}
            >
              {label}
            </Link>
          ))}

          {/* Cart nav item — highlighted when has items */}
          <Link
            href="/cart"
            className={`uppercase transition-colors relative flex items-center gap-1.5 ${
              location === "/cart"
                ? "text-foreground border-b border-foreground pb-0.5"
                : itemCount > 0
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="link-nav-cart"
          >
            CARRITO
            {itemCount > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#25D366] text-white text-[10px] font-black leading-none">
                {itemCount}
              </span>
            )}
          </Link>
        </nav>

        <button
          className="md:hidden text-xs tracking-widest text-muted-foreground hover:text-foreground flex items-center gap-2"
          onClick={() => setMenuOpen((o) => !o)}
          data-testid="button-menu"
        >
          {itemCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#25D366] text-white text-[10px] font-black">
              {itemCount}
            </span>
          )}
          {menuOpen ? "[ CERRAR ]" : "[ MENÚ ]"}
        </button>
      </header>

      {menuOpen && (
        <div className="md:hidden border-b border-border bg-background px-6 py-4 flex flex-col gap-4 z-40 relative" data-testid="nav-mobile">
          {[
            { href: "/", label: "HOME" },
            { href: "/shop", label: "CATÁLOGO" },
            { href: "/showroom", label: "SHOWROOM" },
            { href: "/cart", label: itemCount > 0 ? `CARRITO (${itemCount})` : "CARRITO" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`text-xs tracking-[0.3em] uppercase transition-colors ${
                href === "/cart" && itemCount > 0
                  ? "text-foreground font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
        </div>
      )}

      {/* MARQUEE TICKER */}
      <div className="relative z-10 border-b border-border bg-background overflow-hidden py-2.5 select-none">
        <div className="marquee-track text-xs tracking-[0.3em] text-muted-foreground uppercase whitespace-nowrap">
          {[...Array(2)].map((_, i) => (
            <span key={i} className="flex items-center gap-0">
              {[
                "CREW SINCE 2020",
                "LA PRENDA ES EL MENSAJE",
                "PEREIRA · COLOMBIA",
                "SHOWROOM PRIVADO",
                "PIEZAS EXCLUSIVAS",
                "ATENCIÓN PERSONALIZADA",
                "NUEVAS COLECCIONES",
                "COMUNIDAD CREW",
              ].map((item, j) => (
                <span key={j} className="flex items-center">
                  <span className="px-6">{item}</span>
                  <span className="text-border px-2">·</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* MAIN */}
      <main className="relative z-10 px-4 md:px-8 py-8 max-w-7xl mx-auto" style={{ paddingBottom: itemCount > 0 && location !== "/cart" ? "88px" : undefined }}>
        {children}
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-border px-6 py-10 mt-16">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-8">
          <div>
            <img src="/logo.jpg" alt="CREW" className="h-12 w-auto mb-2" />
            <div className="text-xs text-muted-foreground tracking-widest max-w-xs leading-relaxed">
              Showroom privado. Piezas seleccionadas. Atención personalizada.
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="text-xs tracking-widest text-muted-foreground mb-1">ACCESO</div>
            <Link href="/shop" className="text-xs text-muted-foreground hover:text-foreground tracking-widest transition-colors">CATÁLOGO</Link>
            <Link href="/showroom" className="text-xs text-muted-foreground hover:text-foreground tracking-widest transition-colors">SHOWROOM</Link>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground tracking-widest transition-colors">COMUNIDAD WA</a>
          </div>
          <div className="flex flex-col gap-2">
            <div className="text-xs tracking-widest text-muted-foreground mb-1">CONTÁCTANOS</div>
            <a href={WA_LINK} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground tracking-widest transition-colors">WhatsApp</a>
            <span className="text-xs text-muted-foreground tracking-widest">Pereira, Colombia</span>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-border flex justify-between items-center">
          <span className="text-xs text-muted-foreground tracking-widest">© 2025 CREW — Todos los derechos reservados</span>
        </div>
      </footer>

      {/* MUSIC PLAYER */}
      <MusicPlayer />

      {/* ─── FLOATING CART BAR ─────────────────────────────────────── */}
      {itemCount > 0 && location !== "/cart" && (
        <Link
          href="/cart"
          className="fixed bottom-0 left-0 right-0 z-40 block group"
        >
          {/* Green accent top border */}
          <div className="h-[3px] bg-[#25D366]" />

          <div className="bg-foreground text-background flex items-stretch gap-0 group-hover:opacity-95 transition-opacity">
            {/* Product thumbnails — stacked */}
            <div className="flex items-center px-3 py-2 gap-0 flex-shrink-0 border-r border-background/10">
              {cartItems.slice(0, 4).map((item, i) => (
                <div
                  key={item.id}
                  className="w-11 h-11 border-2 border-foreground overflow-hidden flex-shrink-0 bg-background/20"
                  style={{ marginLeft: i > 0 ? "-10px" : "0", zIndex: 4 - i, position: "relative" }}
                >
                  {item.product?.imageUrl ? (
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name ?? ""}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[9px] opacity-40">□</div>
                  )}
                </div>
              ))}
              {itemCount > 4 && (
                <div
                  className="w-11 h-11 bg-background/20 flex items-center justify-center text-xs font-black border-2 border-foreground flex-shrink-0"
                  style={{ marginLeft: "-10px", position: "relative", zIndex: 0 }}
                >
                  +{itemCount - 4}
                </div>
              )}
            </div>

            {/* Product count + names */}
            <div className="flex-1 min-w-0 px-4 py-2 flex flex-col justify-center">
              <div className="text-xs font-black tracking-[0.2em] uppercase leading-tight">
                {itemCount === 1 ? "1 PRODUCTO" : `${itemCount} PRODUCTOS`}
              </div>
              <div className="text-[10px] tracking-widest opacity-50 uppercase truncate leading-tight mt-0.5">
                {cartItems.map(i => i.product?.name ?? "").filter(Boolean).slice(0, 2).join(" · ")}
                {cartItems.length > 2 ? ` · +${cartItems.length - 2}` : ""}
              </div>
            </div>

            {/* Total */}
            <div className="flex-shrink-0 flex flex-col justify-center px-4 py-2 border-l border-background/10 text-right hidden sm:flex">
              <div className="text-base font-black leading-none">
                ${Number(cart?.total ?? 0).toLocaleString("es-CO")}
              </div>
              <div className="text-[9px] tracking-widest opacity-40 uppercase">COP</div>
            </div>

            {/* CTA */}
            <div className="flex-shrink-0 flex items-center bg-[#25D366] text-white px-5 py-3 gap-2 font-black text-xs tracking-[0.15em] uppercase">
              <CartBagIcon size={15} />
              <span className="hidden sm:inline">IR AL CARRITO</span>
              <span className="sm:hidden text-sm font-black">
                ${Number(cart?.total ?? 0).toLocaleString("es-CO")}
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* WHATSAPP FLOAT */}
      <a
        href={WA_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-float"
        style={{ bottom: itemCount > 0 && location !== "/cart" ? "80px" : undefined }}
        title="Únete a la comunidad CREW"
      >
        <WhatsAppIcon />
        ÚNETE A LA COMUNIDAD
      </a>
    </div>
  );
}
