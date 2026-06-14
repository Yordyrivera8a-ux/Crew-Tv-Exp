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

const STATUSES = [
  { value: "all", label: "TODOS" },
  { value: "active", label: "ACTIVOS" },
  { value: "out", label: "SIN STOCK" },
];

/* ── Mobile product card ── */
function ProductCard({
  p,
  toggling,
  deleting,
  onToggle,
  onDelete,
}: {
  p: Product;
  toggling: number | null;
  deleting: number | null;
  onToggle: (p: Product) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="border border-white/10 p-3 flex gap-3 items-start hover:bg-white/[0.02] transition-colors">
      {p.imageUrl ? (
        <img
          src={p.imageUrl}
          alt={p.name}
          className="w-14 h-14 object-cover shrink-0"
        />
      ) : (
        <div className="w-14 h-14 bg-white/5 shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs tracking-wide font-bold truncate">{p.name}</p>
        <p className="text-[10px] text-white/40 tracking-widest mt-0.5">
          ${Number(p.price).toLocaleString("es-CO")}
          {p.originalPrice && (
            <span className="line-through ml-2 text-white/20">
              ${Number(p.originalPrice).toLocaleString("es-CO")}
            </span>
          )}
        </p>
        {p.stockQuantity != null && (
          <p
            className={`text-[10px] tracking-widest mt-0.5 ${
              p.stockQuantity === 0 ? "text-red-400/60" : "text-white/30"
            }`}
          >
            {p.stockQuantity} uds
          </p>
        )}
        <div className="flex gap-2 mt-2 flex-wrap">
          <button
            onClick={() => onToggle(p)}
            disabled={toggling === p.id}
            className={`text-[10px] px-2 py-1 border transition-colors disabled:opacity-40 tracking-widest ${
              p.inStock
                ? "border-green-400/40 text-green-400"
                : "border-red-400/40 text-red-400"
            }`}
          >
            {p.inStock ? "ACTIVO" : "SIN STOCK"}
          </button>
          <Link
            href={`/admin/products/${p.id}`}
            className="text-[10px] px-2 py-1 border border-white/20 text-white/50 hover:text-white hover:border-white transition-colors tracking-widest"
          >
            EDITAR
          </Link>
          <button
            onClick={() => onDelete(p.id)}
            disabled={deleting === p.id}
            className="text-[10px] px-2 py-1 border border-red-400/20 text-red-400/50 hover:text-red-400 hover:border-red-400 transition-colors disabled:opacity-40 tracking-widest"
          >
            {deleting === p.id ? "..." : "ELIMINAR"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Desktop table row ── */
function ProductRow({
  p,
  toggling,
  deleting,
  onToggle,
  onDelete,
}: {
  p: Product;
  toggling: number | null;
  deleting: number | null;
  onToggle: (p: Product) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <tr className="hover:bg-white/[0.03] transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          {p.imageUrl ? (
            <img src={p.imageUrl} alt={p.name} className="w-10 h-10 object-cover shrink-0" />
          ) : (
            <div className="w-10 h-10 bg-white/5 shrink-0" />
          )}
          <span className="truncate max-w-[180px]">{p.name}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        ${Number(p.price).toLocaleString("es-CO")}
        {p.originalPrice && (
          <span className="text-white/30 line-through ml-2">
            ${Number(p.originalPrice).toLocaleString("es-CO")}
          </span>
        )}
      </td>
      <td className="px-4 py-3 text-white/50">{p.sizes?.join(", ") || "—"}</td>
      <td className="px-4 py-3">
        {p.stockQuantity != null ? (
          <span className={p.stockQuantity === 0 ? "text-red-400/60" : "text-white/50"}>
            {p.stockQuantity} uds
          </span>
        ) : (
          <span className="text-white/20">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        <button
          onClick={() => onToggle(p)}
          disabled={toggling === p.id}
          className={`text-xs px-2 py-1 border transition-colors disabled:opacity-40 ${
            p.inStock
              ? "border-green-400/40 text-green-400 hover:bg-green-400 hover:text-black"
              : "border-red-400/40 text-red-400 hover:bg-red-400 hover:text-black"
          }`}
        >
          {p.inStock ? "ACTIVO" : "SIN STOCK"}
        </button>
      </td>
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-3">
          <Link
            href={`/admin/products/${p.id}`}
            className="text-white/40 hover:text-white transition-colors"
          >
            EDITAR
          </Link>
          <button
            onClick={() => onDelete(p.id)}
            disabled={deleting === p.id}
            className="text-red-400/40 hover:text-red-400 transition-colors disabled:opacity-40"
          >
            {deleting === p.id ? "..." : "ELIMINAR"}
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ── Main page ── */
export function AdminProducts() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [deleting, setDeleting] = useState<number | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await adminFetch("/admin/products?limit=500");
    const d = (await r.json()) as { products: Product[]; total: number };
    setAllProducts(d.products);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleStock = async (product: Product) => {
    setToggling(product.id);
    await adminFetch(`/admin/products/${product.id}`, {
      method: "PATCH",
      body: JSON.stringify({ inStock: !product.inStock }),
    });
    setAllProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, inStock: !p.inStock } : p
      )
    );
    setToggling(null);
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("¿Eliminar este producto? Esta acción no se puede deshacer."))
      return;
    setDeleting(id);
    await adminFetch(`/admin/products/${id}`, { method: "DELETE" });
    setAllProducts((prev) => prev.filter((p) => p.id !== id));
    setDeleting(null);
  };

  const filtered = allProducts.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      status === "all" ||
      (status === "active" && p.inStock) ||
      (status === "out" && !p.inStock);
    return matchSearch && matchStatus;
  });

  const categoryOrder = [...new Set(allProducts.map((p) => p.category))];
  const grouped = categoryOrder
    .map((cat) => ({
      category: cat,
      products: filtered.filter((p) => p.category === cat),
    }))
    .filter((g) => g.products.length > 0);

  const scrollTo = (cat: string) => {
    document
      .getElementById(`admin-cat-${cat}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <AdminLayout>
      <div className="p-4 md:p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6 md:mb-8">
          <div>
            <p className="text-xs tracking-[0.5em] text-white/40 mb-1">GESTIÓN</p>
            <h1 className="text-2xl md:text-3xl font-black tracking-tighter uppercase">
              Productos{" "}
              <span className="text-white/30 text-xl">({filtered.length})</span>
            </h1>
          </div>
          <Link
            href="/admin/products/new"
            className="bg-white text-black text-xs tracking-[0.3em] px-5 py-3 font-bold hover:bg-white/80 transition-colors shrink-0"
          >
            + NUEVO
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6 md:mb-8">
          <input
            type="text"
            placeholder="BUSCAR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border border-white/20 text-white text-xs tracking-widest px-4 py-2.5 focus:border-white outline-none transition-colors flex-1 sm:max-w-xs"
          />
          <div className="flex border border-white/20">
            {STATUSES.map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setStatus(value)}
                className={`text-xs tracking-widest px-4 py-2.5 transition-colors flex-1 sm:flex-none ${
                  status === value
                    ? "bg-white text-black"
                    : "text-white/40 hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Category anchors */}
        {!loading && grouped.length > 1 && (
          <div className="flex gap-2 flex-wrap mb-6 md:mb-8">
            {grouped.map(({ category, products }) => (
              <button
                key={category}
                onClick={() => scrollTo(category)}
                className="text-xs tracking-widest px-3 py-1.5 border border-white/20 hover:border-white hover:bg-white hover:text-black transition-colors uppercase"
              >
                {category}{" "}
                <span className="text-white/40 ml-1">{products.length}</span>
              </button>
            ))}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="text-xs text-white/30 tracking-widest py-12 text-center">
            CARGANDO...
          </div>
        ) : grouped.length === 0 ? (
          <div className="border border-white/10 p-12 text-center text-xs text-white/30 tracking-widest">
            SIN RESULTADOS
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {grouped.map(({ category, products }) => (
              <section key={category} id={`admin-cat-${category}`}>
                {/* Category header */}
                <div className="flex items-center gap-4 mb-0">
                  <span className="text-xs tracking-[0.4em] text-white/40 uppercase">
                    {category}
                  </span>
                  <div className="flex-1 h-px bg-white/10" />
                  <span className="text-xs text-white/20 tracking-widest">
                    {products.length}
                  </span>
                </div>

                {/* Mobile: cards */}
                <div className="md:hidden flex flex-col gap-0 border border-white/10 border-t-0 divide-y divide-white/5">
                  {products.map((p) => (
                    <ProductCard
                      key={p.id}
                      p={p}
                      toggling={toggling}
                      deleting={deleting}
                      onToggle={toggleStock}
                      onDelete={deleteProduct}
                    />
                  ))}
                </div>

                {/* Desktop: table */}
                <div className="hidden md:block border border-white/10 border-t-0 overflow-x-auto">
                  <table className="w-full text-xs tracking-widest">
                    <thead>
                      <tr className="border-b border-white/10 text-white/30">
                        <th className="text-left px-4 py-2.5">PRODUCTO</th>
                        <th className="text-left px-4 py-2.5">PRECIO</th>
                        <th className="text-left px-4 py-2.5">TALLAS</th>
                        <th className="text-left px-4 py-2.5">STOCK</th>
                        <th className="text-left px-4 py-2.5">ESTADO</th>
                        <th className="text-right px-4 py-2.5">ACCIONES</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {products.map((p) => (
                        <ProductRow
                          key={p.id}
                          p={p}
                          toggling={toggling}
                          deleting={deleting}
                          onToggle={toggleStock}
                          onDelete={deleteProduct}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
