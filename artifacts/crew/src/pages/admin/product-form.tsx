import { useState, useEffect, FormEvent, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin-layout";
import { adminFetch } from "@/hooks/use-admin-auth";
import {
  getGetFeaturedProductsQueryKey,
  getGetCategoriesQueryKey,
  getListProductsQueryKey,
} from "@workspace/api-client-react";

const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

interface ProductForm {
  name: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  imageUrl: string;
  images: string[];
  sizes: string[];
  colors: string;
  tags: string;
  inStock: boolean;
  stockQuantity: string;
  featured: boolean;
}

const EMPTY: ProductForm = {
  name: "",
  description: "",
  price: "",
  originalPrice: "",
  category: "",
  imageUrl: "",
  images: [],
  sizes: [],
  colors: "",
  tags: "",
  inStock: true,
  stockQuantity: "",
  featured: false,
};

const inputClass = "bg-transparent border border-white/20 text-white text-xs tracking-wide px-4 py-3 focus:border-white outline-none transition-colors";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs tracking-widest text-white/40">{label}</label>
      {children}
    </div>
  );
}

export function AdminProductForm() {
  const params = useParams<{ id?: string }>();
  const isNew = !params.id || params.id === "new";
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadingExtra, setUploadingExtra] = useState<number | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const extraFileRef1 = useRef<HTMLInputElement>(null);
  const extraFileRef2 = useRef<HTMLInputElement>(null);
  const extraRefs = [extraFileRef1, extraFileRef2];

  useEffect(() => {
    fetch("/api/products/categories")
      .then((r) => r.json())
      .then((cats: string[]) => {
        const sorted = cats.sort();
        setCategories(sorted);
        if (isNew && sorted.length > 0) {
          setForm((f) => f.category === "" ? { ...f, category: sorted[0] } : f);
        }
      })
      .catch(() => {});
  }, [isNew]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const token = localStorage.getItem("crew_admin_token");
      const r = await fetch("/api/admin/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!r.ok) throw new Error("Upload failed");
      const d = await r.json() as { url: string };
      set("imageUrl", d.url);
    } catch {
      setError("Error al subir la imagen. Intentá de nuevo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (isNew) return;
    adminFetch(`/admin/products/${params.id}`)
      .then((r) => r.json())
      .then((p: Record<string, unknown>) => {
        setForm({
          name: String(p.name ?? ""),
          description: String(p.description ?? ""),
          price: String(p.price ?? ""),
          originalPrice: String(p.originalPrice ?? ""),
          category: String(p.category ?? ""),
          imageUrl: String(p.imageUrl ?? ""),
          images: Array.isArray(p.images) ? (p.images as string[]) : [],
          sizes: Array.isArray(p.sizes) ? (p.sizes as string[]) : [],
          colors: Array.isArray(p.colors) ? (p.colors as string[]).join(", ") : "",
          tags: Array.isArray(p.tags) ? (p.tags as string[]).join(", ") : "",
          inStock: Boolean(p.inStock),
          stockQuantity: p.stockQuantity != null ? String(p.stockQuantity) : "",
          featured: Boolean(p.featured),
        });
      })
      .finally(() => setLoading(false));
  }, [params.id, isNew]);

  const set = (key: keyof ProductForm, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleExtraImageUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingExtra(idx);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const token = localStorage.getItem("crew_admin_token");
      const r = await fetch("/api/admin/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!r.ok) throw new Error("Upload failed");
      const d = await r.json() as { url: string };
      setForm((f) => {
        const imgs = [...f.images];
        imgs[idx] = d.url;
        return { ...f, images: imgs };
      });
    } catch {
      setError("Error al subir la imagen adicional.");
    } finally {
      setUploadingExtra(null);
      const ref = extraRefs[idx];
      if (ref.current) ref.current.value = "";
    }
  };

  const removeExtraImage = (idx: number) => {
    setForm((f) => {
      const imgs = [...f.images];
      imgs.splice(idx, 1);
      return { ...f, images: imgs };
    });
  };

  const toggleSize = (size: string) => {
    set("sizes", form.sizes.includes(size)
      ? form.sizes.filter((s) => s !== size)
      : [...form.sizes, size]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.category) {
      setError("Seleccioná una categoría antes de guardar.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const body = {
        ...form,
        colors: form.colors.split(",").map((s) => s.trim()).filter(Boolean),
        tags: form.tags.split(",").map((s) => s.trim()).filter(Boolean),
        price: form.price,
        originalPrice: form.originalPrice || undefined,
        stockQuantity: form.stockQuantity !== "" ? parseInt(form.stockQuantity, 10) : null,
        images: form.images.filter(Boolean),
      };
      const r = await adminFetch(
        isNew ? "/admin/products" : `/admin/products/${params.id}`,
        { method: isNew ? "POST" : "PATCH", body: JSON.stringify(body) }
      );
      if (!r.ok) throw new Error("Error al guardar");
      await Promise.all([
        qc.invalidateQueries({ queryKey: getGetFeaturedProductsQueryKey() }),
        qc.invalidateQueries({ queryKey: getListProductsQueryKey() }),
        qc.invalidateQueries({ queryKey: getGetCategoriesQueryKey() }),
      ]);
      navigate("/admin/products");
    } catch {
      setError("Error al guardar el producto. Revisá los campos.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-8 text-xs text-white/40 tracking-widest">CARGANDO...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-8 max-w-2xl">
        <div className="mb-8">
          <p className="text-xs tracking-[0.5em] text-white/40 mb-1">
            {isNew ? "NUEVO PRODUCTO" : "EDITAR PRODUCTO"}
          </p>
          <h1 className="text-3xl font-black tracking-tighter uppercase">
            {isNew ? "Crear" : form.name || "Producto"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Nombre */}
          <Field label="NOMBRE *">
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
              placeholder="Ej: CREW Logo Tee"
            />
          </Field>

          {/* Descripción */}
          <Field label="DESCRIPCIÓN">
            <textarea
              className={`${inputClass} resize-none h-24`}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Descripción del producto..."
            />
          </Field>

          {/* Precios */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="PRECIO *">
              <input
                className={inputClass}
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                required
                placeholder="0.00"
              />
            </Field>
            <Field label="PRECIO ORIGINAL (opcional)">
              <input
                className={inputClass}
                type="number"
                step="0.01"
                value={form.originalPrice}
                onChange={(e) => set("originalPrice", e.target.value)}
                placeholder="0.00"
              />
            </Field>
          </div>

          {/* Stock */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="STOCK (unidades)">
              <input
                className={inputClass}
                type="number"
                min="0"
                value={form.stockQuantity}
                onChange={(e) => set("stockQuantity", e.target.value)}
                placeholder="Dejar vacío = sin límite"
              />
            </Field>
          </div>

          {/* Categoría */}
          <Field label="CATEGORÍA *">
            <select
              className={`${inputClass} bg-black`}
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              required
            >
              {categories.length === 0 && (
                <option value="" disabled>CARGANDO...</option>
              )}
              {categories.length > 0 && !form.category && (
                <option value="" disabled>— SELECCIONÁ UNA CATEGORÍA —</option>
              )}
              {categories.map((c) => (
                <option key={c} value={c}>{c.toUpperCase()}</option>
              ))}
            </select>
          </Field>

          {/* Imágenes */}
          <Field label="IMÁGENES (HASTA 3)">
            <div className="grid grid-cols-3 gap-3">

              {/* Slot 0 — imagen principal */}
              <div className="flex flex-col gap-1.5">
                <p className="text-[10px] tracking-widest text-white/30">PRINCIPAL</p>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                <div
                  className="border border-dashed border-white/30 hover:border-white/60 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 py-6 relative"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (!file) return;
                    const dt = new DataTransfer();
                    dt.items.add(file);
                    if (fileInputRef.current) {
                      fileInputRef.current.files = dt.files;
                      fileInputRef.current.dispatchEvent(new Event("change", { bubbles: true }));
                    }
                  }}
                >
                  {uploading ? (
                    <p className="text-[10px] tracking-widest text-white/40 animate-pulse">SUBIENDO...</p>
                  ) : form.imageUrl ? (
                    <>
                      <img src={form.imageUrl} alt="preview" className="w-20 h-20 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      <p className="text-[10px] tracking-widest text-white/30">CAMBIAR</p>
                    </>
                  ) : (
                    <>
                      <span className="text-2xl text-white/20">↑</span>
                      <p className="text-[10px] tracking-widest text-white/30 text-center">SUBIR</p>
                    </>
                  )}
                </div>
                {form.imageUrl && (
                  <button type="button" onClick={() => set("imageUrl", "")} className="text-[10px] tracking-widest text-red-400/60 hover:text-red-400 text-center">✕ QUITAR</button>
                )}
              </div>

              {/* Slots 1 y 2 — imágenes adicionales */}
              {[0, 1].map((idx) => (
                <div key={idx} className="flex flex-col gap-1.5">
                  <p className="text-[10px] tracking-widest text-white/30">IMAGEN {idx + 2}</p>
                  <input
                    ref={extraRefs[idx]}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleExtraImageUpload(idx, e)}
                  />
                  <div
                    className="border border-dashed border-white/30 hover:border-white/60 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 py-6"
                    onClick={() => extraRefs[idx].current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files[0];
                      if (!file) return;
                      const dt = new DataTransfer();
                      dt.items.add(file);
                      if (extraRefs[idx].current) {
                        extraRefs[idx].current.files = dt.files;
                        extraRefs[idx].current.dispatchEvent(new Event("change", { bubbles: true }));
                      }
                    }}
                  >
                    {uploadingExtra === idx ? (
                      <p className="text-[10px] tracking-widest text-white/40 animate-pulse">SUBIENDO...</p>
                    ) : form.images[idx] ? (
                      <>
                        <img src={form.images[idx]} alt={`extra ${idx + 1}`} className="w-20 h-20 object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                        <p className="text-[10px] tracking-widest text-white/30">CAMBIAR</p>
                      </>
                    ) : (
                      <>
                        <span className="text-2xl text-white/20">+</span>
                        <p className="text-[10px] tracking-widest text-white/30 text-center">AGREGAR</p>
                      </>
                    )}
                  </div>
                  {form.images[idx] && (
                    <button type="button" onClick={() => removeExtraImage(idx)} className="text-[10px] tracking-widest text-red-400/60 hover:text-red-400 text-center">✕ QUITAR</button>
                  )}
                </div>
              ))}
            </div>

            {/* URL manual solo para imagen principal */}
            <input
              className={`${inputClass} mt-2`}
              value={form.imageUrl}
              onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="O pegá una URL para la imagen principal..."
            />
          </Field>

          {/* Tallas */}
          <Field label="TALLAS">
            <div className="flex gap-2 flex-wrap">
              {ALL_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={`text-xs tracking-widest px-4 py-2 border transition-colors ${
                    form.sizes.includes(size)
                      ? "bg-white text-black border-white"
                      : "border-white/20 text-white/50 hover:border-white/60"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </Field>

          {/* Colores */}
          <Field label="COLORES (separados por coma)">
            <input
              className={inputClass}
              value={form.colors}
              onChange={(e) => set("colors", e.target.value)}
              placeholder="Negro, Blanco, Gris"
            />
          </Field>

          {/* Tags */}
          <Field label="ETIQUETAS (separadas por coma)">
            <input
              className={inputClass}
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="streetwear, premium, logo"
            />
          </Field>

          {/* Toggles */}
          <div className="flex gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <button
                type="button"
                onClick={() => set("inStock", !form.inStock)}
                className={`w-10 h-5 border transition-colors relative ${
                  form.inStock ? "bg-white border-white" : "border-white/30"
                }`}
              >
                <span className={`absolute top-0.5 transition-all w-4 h-4 ${
                  form.inStock ? "left-5 bg-black" : "left-0.5 bg-white/30"
                }`} />
              </button>
              <span className="text-xs tracking-widest text-white/60">EN STOCK</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <button
                type="button"
                onClick={() => set("featured", !form.featured)}
                className={`w-10 h-5 border transition-colors relative ${
                  form.featured ? "bg-white border-white" : "border-white/30"
                }`}
              >
                <span className={`absolute top-0.5 transition-all w-4 h-4 ${
                  form.featured ? "left-5 bg-black" : "left-0.5 bg-white/30"
                }`} />
              </button>
              <span className="text-xs tracking-widest text-white/60">DESTACADO</span>
            </label>
          </div>

          {error && (
            <p className="text-xs tracking-widest text-red-400">{error}</p>
          )}

          {/* Actions */}
          <div className="flex gap-4 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-white text-black text-xs tracking-[0.4em] px-8 py-3 font-bold hover:bg-white/80 transition-colors disabled:opacity-50"
            >
              {saving ? "GUARDANDO..." : isNew ? "CREAR PRODUCTO" : "GUARDAR CAMBIOS"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/products")}
              className="border border-white/20 text-white text-xs tracking-[0.3em] px-8 py-3 hover:border-white transition-colors"
            >
              CANCELAR
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
