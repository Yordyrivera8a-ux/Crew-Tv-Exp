import { ReactNode } from "react";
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

  return (
    <div className="min-h-screen bg-black text-white flex" style={{ fontFamily: "'Space Mono', monospace" }}>
      {/* SIDEBAR */}
      <aside className="w-56 border-r border-white/10 flex flex-col shrink-0">
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <Link href="/">
            <img src="/logo.jpg" alt="Crew" className="w-10 h-10 object-cover" />
          </Link>
          <p className="text-xs text-white/40 tracking-widest mt-2">ADMIN PANEL</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 flex flex-col gap-1">
          {NAV.map(({ href, label, icon }) => {
            const active = location === href || (href !== "/admin" && location.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 text-xs tracking-widest transition-colors ${
                  active
                    ? "bg-white text-black"
                    : "text-white/50 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User */}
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

      {/* MAIN */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
