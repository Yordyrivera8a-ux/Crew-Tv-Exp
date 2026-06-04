import { useEffect, useState } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { adminFetch } from "@/hooks/use-admin-auth";

interface Stats {
  totalProducts: number;
  activeProducts: number;
  outOfStock: number;
  totalOrders: number;
  totalRevenue: number;
  byCategory: { category: string; count: number }[];
}

interface Analytics {
  totalClicks: number;
  todayClicks: number;
  topProducts: { productId: number; clicks: number; productName?: string }[];
  last7Days: { day: string; clicks: number }[];
}

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminFetch("/admin/stats").then((r) => r.json()),
      adminFetch("/admin/analytics").then((r) => r.json()),
    ]).then(([s, a]) => {
      setStats(s as Stats);
      setAnalytics(a as Analytics);
    }).finally(() => setLoading(false));
  }, []);

  const statCards = stats
    ? [
        { label: "TOTAL PRODUCTOS", value: stats.totalProducts, color: "text-white" },
        { label: "ACTIVOS", value: stats.activeProducts, color: "text-green-400" },
        { label: "SIN STOCK", value: stats.outOfStock, color: "text-red-400" },
        { label: "PEDIDOS", value: stats.totalOrders, color: "text-white" },
        {
          label: "INGRESOS",
          value: `$${Number(stats.totalRevenue).toLocaleString("es-CO")}`,
          color: "text-white",
        },
      ]
    : [];

  return (
    <AdminLayout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-10">
          <p className="text-xs tracking-[0.5em] text-white/40 mb-1">CREW ADMIN</p>
          <h1 className="text-3xl font-black tracking-tighter uppercase">Dashboard</h1>
        </div>

        {loading ? (
          <div className="text-xs text-white/40 tracking-widest">CARGANDO...</div>
        ) : (
          <>
            {/* STAT CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-px bg-white/10 mb-10">
              {statCards.map(({ label, value, color }) => (
                <div key={label} className="bg-black p-6 flex flex-col gap-2">
                  <p className="text-xs tracking-widest text-white/40">{label}</p>
                  <p className={`text-3xl font-black ${color}`}>{value}</p>
                </div>
              ))}
            </div>

            {/* ANALYTICS */}
            {analytics && (
              <div className="mb-10">
                <p className="text-xs tracking-[0.4em] text-white/40 mb-4">ANALÍTICA — CLICS EN COMPRAR</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-white/10 mb-6">
                  <div className="bg-black p-5">
                    <p className="text-xs tracking-widest text-white/40 mb-1">TOTAL CLICS</p>
                    <p className="text-2xl font-black">{Number(analytics.totalClicks).toLocaleString("es-CO")}</p>
                  </div>
                  <div className="bg-black p-5">
                    <p className="text-xs tracking-widest text-white/40 mb-1">HOY</p>
                    <p className="text-2xl font-black text-green-400">{Number(analytics.todayClicks).toLocaleString("es-CO")}</p>
                  </div>
                </div>
                {analytics.topProducts.length > 0 && (
                  <div className="border border-white/10 divide-y divide-white/10">
                    <div className="flex justify-between px-4 py-2 text-xs tracking-widest text-white/30">
                      <span>PRODUCTO</span>
                      <span>CLICS</span>
                    </div>
                    {analytics.topProducts.map(({ productId, clicks }, i) => {
                      const maxClicks = analytics.topProducts[0]?.clicks ?? 1;
                      const pct = Math.round((Number(clicks) / Number(maxClicks)) * 100);
                      return (
                        <div key={productId} className="flex items-center justify-between px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="text-white/20 text-xs w-4">{i + 1}</span>
                            <span className="text-xs tracking-widest text-white/70">
                              ID #{productId}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-24 h-px bg-white/10 relative">
                              <div className="absolute inset-y-0 left-0 bg-white" style={{ width: `${pct}%`, height: "1px" }} />
                            </div>
                            <span className="text-xs font-bold w-6 text-right">{Number(clicks)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* BY CATEGORY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <p className="text-xs tracking-[0.4em] text-white/40 mb-4">POR CATEGORÍA</p>
                <div className="border border-white/10 divide-y divide-white/10">
                  {stats?.byCategory.map(({ category, count }) => {
                    const pct = stats.totalProducts
                      ? Math.round((Number(count) / stats.totalProducts) * 100)
                      : 0;
                    return (
                      <div key={category} className="flex items-center justify-between px-4 py-3">
                        <span className="text-xs tracking-widest uppercase">{category}</span>
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-px bg-white/10 relative">
                            <div
                              className="absolute inset-y-0 left-0 bg-white"
                              style={{ width: `${pct}%`, height: "1px" }}
                            />
                          </div>
                          <span className="text-xs text-white/40 w-6 text-right">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* QUICK ACTIONS */}
              <div>
                <p className="text-xs tracking-[0.4em] text-white/40 mb-4">ACCIONES RÁPIDAS</p>
                <div className="flex flex-col gap-3">
                  <Link
                    href="/admin/products/new"
                    className="border border-white/20 px-5 py-4 text-xs tracking-widest hover:bg-white hover:text-black transition-colors flex items-center justify-between"
                  >
                    <span>+ NUEVO PRODUCTO</span>
                    <span className="text-white/40">→</span>
                  </Link>
                  <Link
                    href="/admin/products"
                    className="border border-white/20 px-5 py-4 text-xs tracking-widest hover:bg-white hover:text-black transition-colors flex items-center justify-between"
                  >
                    <span>☰ VER TODOS LOS PRODUCTOS</span>
                    <span className="text-white/40">→</span>
                  </Link>
                  <Link
                    href="/admin/orders"
                    className="border border-white/20 px-5 py-4 text-xs tracking-widest hover:bg-white hover:text-black transition-colors flex items-center justify-between"
                  >
                    <span>◫ VER PEDIDOS</span>
                    <span className="text-white/40">→</span>
                  </Link>
                  <a
                    href="/"
                    target="_blank"
                    className="border border-white/10 px-5 py-4 text-xs tracking-widest text-white/40 hover:text-white transition-colors flex items-center justify-between"
                  >
                    <span>↗ VER TIENDA</span>
                    <span>→</span>
                  </a>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
