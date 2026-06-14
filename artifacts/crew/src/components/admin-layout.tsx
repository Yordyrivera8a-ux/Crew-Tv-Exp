import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAdminAuth } from "@/hooks/use-admin-auth";

const NAV = [
  { href: "/admin", label: "DASHBOARD", icon: "▦" },
  { href: "/admin/products", label: "PRODUCTOS", icon: "☰" },
  { href: "/admin/orders", label: "PEDIDOS", icon: "◫" },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { username, logout } = useAdminAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col md:flex-row" style={{ fontFamily: "'Space Mono', monospace" }}>

      {/* ── MOBILE TOP BAR ── */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
        <Link href="/">
          <img src="/logo.jpg" alt="Crew" className="w-8 h-8 object-cover" />
        </Link>
        <span className="text-xs tracking-[0.4em] text-white/40">ADMIN</span>
        <button
          onClick={() => setOpen(true)}
          className="text-white/60 hover:text-white transition-colors text-xl leading-none"
          aria-label="Abrir menú"
        >
          ☰
        </button>
      </header>

      {/* ── MOBILE DRAWER OVERLAY ── */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/70"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── MOBILE DRAWER ── */}
      <div
        className={`md:hidden fixed top-0 right-0 h-full w-64 z-50 bg-black border-l border-white/10 flex flex-col transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <p className="text-xs tracking-widest text-white/40">MENÚ</p>
          <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white text-lg">✕</button>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-1">
          {NAV.map(({ href, label, icon }) => {
            const active = location === href || (href !== "/admin" && location.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 text-xs tracking-widest transition-colors ${
                  active ? "bg-white text-black" : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10">
          <p className="text-xs text-white/30 tracking-widest mb-3">{username}</p>
          <button
            onClick={() => { logout(); setOpen(false); }}
            className="text-xs text-white/40 hover:text-white tracking-widest transition-colors"
          >
            → CERRAR SESIÓN
          </button>
        </div>
      </div>

      {/* ── DESKTOP SIDEBAR ── */}
      <aside className="hidden md:flex w-56 border-r border-white/10 flex-col shrink-0">
        <div className="p-6 border-b border-white/10">
          <Link href="/">
            <img src="/logo.jpg" alt="Crew" className="w-10 h-10 object-cover" />
          </Link>
          <p className="text-xs text-white/40 tracking-widest mt-2">ADMIN PANEL</p>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-1">
          {NAV.map(({ href, label, icon }) => {
            const active = location === href || (href !== "/admin" && location.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs tracking-widest transition-colors ${
                  active ? "bg-white text-black" : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10">
          <p className="text-xs text-white/30 tracking-widest mb-2">{username}</p>
          <button
            onClick={logout}
            className="text-xs text-white/40 hover:text-white tracking-widest transition-colors"
          >
            → CERRAR SESIÓN
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
