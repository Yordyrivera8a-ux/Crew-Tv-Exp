import { useEffect, useState, useCallback } from "react";
import { Link } from "wouter";
import { AdminLayout } from "@/components/admin-layout";
import { adminFetch } from "@/hooks/use-admin-auth";

interface Product {
  id: number;
  name: string;
  category: string;
  price: string;
  originalPrice?: string;
  inStock: boolean;
  stockQuantity?: number | null;
  featured: boolean;
  imageUrl: string;
  sizes: string[];
  createdAt: string;
}

const CATEGORIES = ["all", "T-Shirts", "Hoodies", "Shorts", "Caps", "Accessories", "Pants", "Hype"];
const STATUSES = [
  { value: "all", label: "TODOS" },
  { value: "active", label: "ACTIVOS" },
  { value: "out", label: "SIN STOCK" },
];

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "50" });
    if (search) params.set("search", search);
    if (category !== "all") params.set("category", category);
    if (status !== "all") params.set("status", status);

    const r = await adminFetch(`/admin/products?${params}`);
    const d = await r.json() as { products: Product[]; total: number };
    setProducts(d.products);
    setTotal(d.total);
    setLoading(false);
  }, [search, category, status, page]);

  useEffect(() => { load(); }, [load]);

  const toggleStock = async (product: Product) => {
    setToggling(product.id);
    await adminFetch(`/admin/products/${product.id}`, {
      method: "PATCH",
      body: JSON.stringify({ inStock: !product.inStock }),
    });
    await load();
    setToggling(null);
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("¿Eliminar este producto? Esta acción no se puede deshacer.")) return;
    setDeleting(id);
    await adminFetch(`/admin/products/${id}`, { method: "DELETE" });
    await load();
    setDeleting(null);
  };

  const totalPages = Math.ceil(total / 50);

  return (
    <AdminLayout>
      <div className="p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs tracking-[0.5em] text-white/40 mb-1">GESTIÓN</p>
            <h1 className="text-3xl font-black tracking-tighter uppercase">
              Productos <span className="text-white/30 text-xl">({total})</span>
            </h1>
          </div>
          <Link
            href="/admin/products/new"
            className="bg-white text-black text-xs tracking-[0.3em] px-6 py-3 font-bold hover:bg-white/80 transition-colors"
          >
            + NUEVO
          </Link>
        </div>

        {/* FILTERS */}
        <div className="flex flex-wrap gap-3 mb-6">
          {/* Search */}
          <input
            type="text"
            placeholder="BUSCAR..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="bg-transparent border border-white/20 text-white text-xs tracking-widest px-4 py-2 focus:border-white outline-none transition-colors w-52"
          />
          {/* Category */}
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="bg-black border border-white/20 text-white text-xs tracking-widest px-4 py-2 focus:border-white outline-none transition-colors"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === "all" ? "TODAS LAS CATEGORÍAS" : c.toUpperCase()}</option>
            ))}
          </select>
          {/* Status */}
          <div className="flex border border-white/20">
            {STATUSES.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => { setStatus(value); setPage(1); }}
                className={`text-xs tracking-widest px-4 py-2 transition-colors ${
                  status === value ? "bg-white text-black" : "text-white/40 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TABLE */}
        <div className="border border-white/10 overflow-x-auto">
          <table className="w-full text-xs tracking-widest">
            <thead>
              <tr className="border-b border-white/10 text-white/40">
                <th className="text-left px-4 py-3">PRODUCTO</th>
                <th className="text-left px-4 py-3">CATEGORÍA</th>
                <th className="text-left px-4 py-3">PRECIO</th>
                <th className="text-left px-4 py-3">TALLAS</th>
                <th className="text-left px-4 py-3">ESTADO</th>
                <th className="text-right px-4 py-3">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-white/30">
                    CARGANDO...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-white/30">
                    SIN RESULTADOS
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-white/3 transition-colors">
                    {/* Product */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.imageUrl && (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-10 h-10 object-cover shrink-0"
                          />
                        )}
                        <span className="truncate max-w-[180px]">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white/50">{p.category}</td>
                    <td className="px-4 py-3">
                      ${Number(p.price).toLocaleString("es-CO")}
                      {p.originalPrice && (
                        <span className="text-white/30 line-through ml-2">
                          ${Number(p.originalPrice).toLocaleString("es-CO")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-white/50">
                      {p.sizes?.join(", ") || "—"}
                    </td>
                    {/* Status toggle */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleStock(p)}
                        disabled={toggling === p.id}
                        className={`text-xs px-2 py-1 border transition-colors ${
                          p.inStock
                            ? "border-green-400/40 text-green-400 hover:bg-green-400 hover:text-black"
                            : "border-red-400/40 text-red-400 hover:bg-red-400 hover:text-black"
                        } disabled:opacity-40`}
                      >
                        {p.inStock ? "ACTIVO" : "SIN STOCK"}
                      </button>
                    </td>
                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className="text-white/40 hover:text-white transition-colors"
                        >
                          EDITAR
                        </Link>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          disabled={deleting === p.id}
                          className="text-red-400/40 hover:text-red-400 transition-colors disabled:opacity-40"
                        >
                          {deleting === p.id ? "..." : "ELIMINAR"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-xs text-white/30 tracking-widest">
              PÁG {page} / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="text-xs tracking-widest text-white/40 hover:text-white disabled:opacity-20 transition-colors"
              >
                ← ANTERIOR
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="text-xs tracking-widest text-white/40 hover:text-white disabled:opacity-20 transition-colors"
              >
                SIGUIENTE →
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
