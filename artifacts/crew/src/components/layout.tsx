import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useSession } from "@/hooks/use-session";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";

export function Layout({ children }: { children: ReactNode }) {
  const sessionId = useSession();
  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetCartQueryKey({ sessionId }) } },
  );
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const itemCount = cart?.itemCount ?? 0;
  const navLinks = [
    { href: "/", label: "HOME" },
    { href: "/shop", label: "CATALOG" },
    { href: "/cart", label: `CART [${itemCount}]` },
  ];

  return (
    <div className="min-h-screen w-full relative">
      {/* CRT overlays */}
      <div className="crt-scanlines" />
      <div className="crt-vignette" />
      <div className="crt-noise" />

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm px-6 py-4 flex justify-between items-center">
        <Link
          href="/"
          className="glitch-text text-xl md:text-2xl font-bold tracking-[0.15em] uppercase"
          data-text="CREW //"
          data-testid="link-logo"
        >
          CREW //
        </Link>

        {/* DESKTOP NAV */}
        <nav className="hidden md:flex gap-8 text-xs tracking-[0.3em]" data-testid="nav-desktop">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`uppercase transition-colors ${
                location === href
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`link-nav-${href.replace("/", "") || "home"}`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* MOBILE MENU TOGGLE */}
        <button
          className="md:hidden text-xs tracking-widest text-muted-foreground hover:text-foreground"
          onClick={() => setMenuOpen((o) => !o)}
          data-testid="button-menu"
        >
          {menuOpen ? "[ CLOSE ]" : "[ MENU ]"}
        </button>
      </header>

      {/* MOBILE NAV */}
      {menuOpen && (
        <div className="md:hidden border-b border-border bg-background px-6 py-4 flex flex-col gap-4 z-40 relative" data-testid="nav-mobile">
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-xs tracking-[0.3em] uppercase text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
        </div>
      )}

      {/* MAIN */}
      <main className="relative z-10 px-4 md:px-8 py-8 max-w-7xl mx-auto">
        {children}
      </main>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-border px-6 py-6 mt-16">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground tracking-widest">
          <span>CREW // UNDERGROUND BROADCAST</span>
          <span>SIGNAL ENCRYPTED // ALL RIGHTS RESERVED</span>
          <span>FREQ: 808 MHz</span>
        </div>
      </footer>
    </div>
  );
}
