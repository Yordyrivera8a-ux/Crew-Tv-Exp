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
  videoUrl: string;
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
  videoUrl: "",
  sizes: [],
  colors: "",
  tags: "",
  inStock: true,
  stockQuantity: "",
  featured: false,
};

const inputClass =
  "bg-transparent border border-white/20 text-white text-xs tracking-wide px-4 py-3 focus:border-white outline-none transition-colors w-full";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs tracking-widest text-white/40">{label}</label>
      {children}
    </div>
  );
}

type MediaSlot =
  | { kind: "main" }
  | { kind: "extra"; idx: number }
  | { kind: "video" };

export function AdminProductForm() {
  const params = useParams<{ id?: string }>();
  const isNew = !params.id || params.id === "new";
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState<null | "main" | number | "video">(null);
  const [categories, setCategories] = useState<string[]>([]);

  const mainRef = useRef<HTMLInputElement>(null);
  const extraRef0 = useRef<HTMLInputElement>(null);
  const extraRef1 = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const extraRefs = [extraRef0, extraRef1];

  useEffect(() => {
    fetch("/api/products/categories")
      .then((r) => r.json())
      .then((cats: string[]) => {
        const sorted = cats.sort();
        setCategories(sorted);
        if (isNew && sorted.length > 0) {
          setForm((f) => (f.category === "" ? { ...f, category: sorted[0] } : f));
        }
      })
      .catch(() => {});
  }, [isNew]);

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
          videoUrl: p.videoUrl ? String(p.videoUrl) : "",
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

  const uploadFile = async (file: File, slot: MediaSlot) => {
    const uploadKey: "main" | number | "video" =
      slot.kind === "main" ? "main" : slot.kind === "video" ? "video" : slot.idx;
    setUploading(uploadKey);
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
      const d = (await r.json()) as { url: string };
      if (slot.kind === "main") set("imageUrl", d.url);
      else if (slot.kind === "video") set("videoUrl", d.url);
      else {
        setForm((f) => {
          const imgs = [...f.images];
          imgs[slot.idx] = d.url;
          return { ...f, images: imgs };
        });
      }
    } catch {
      setError("Error al subir el archivo. Intentá de nuevo.");
    } finally {
      setUploading(null);
    }
  };

  const handleFileChange =
    (slot: MediaSlot) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) uploadFile(file, slot);
      e.target.value = "";
    };

  const triggerDrop =
    (slot: MediaSlot, ref: React.RefObject<HTMLInputElement | null>) =>
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (!file) return;
      uploadFile(file, slot);
      if (ref.current) ref.current.value = "";
    };

  const toggleSize = (size: string) =>
    set(
      "sizes",
      form.sizes.includes(size)
        ? form.sizes.filter((s) => s !== size)
        : [...form.sizes, size]
    );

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
        colors: form.colors
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        tags: form.tags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        price: form.price,
        originalPrice: form.originalPrice || undefined,
        stockQuantity:
          form.stockQuantity !== "" ? parseInt(form.stockQuantity, 10) : null,
        images: form.images.filter(Boolean),
        videoUrl: form.videoUrl || null,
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
        <div className="p-6 text-xs text-white/40 tracking-widest">CARGANDO...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 max-w-2xl mx-auto">
        <div className="mb-6 md:mb-8">
          <p className="text-xs tracking-[0.5em] text-white/40 mb-1">
            {isNew ? "NUEVO PRODUCTO" : "EDITAR PRODUCTO"}
          </p>
          <h1 className="text-2xl md:text-3xl font-black tracking-tighter uppercase">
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
                inputMode="decimal"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                required
                placeholder="0.00"
              />
            </Field>
            <Field label="PRECIO ORIGINAL">
              <input
                className={inputClass}
                type="number"
                step="0.01"
                inputMode="decimal"
                value={form.originalPrice}
                onChange={(e) => set("originalPrice", e.target.value)}
                placeholder="0.00"
              />
            </Field>
          </div>

          {/* Stock */}
          <Field label="STOCK (unidades)">
            <input
              className={inputClass}
              type="number"
              inputMode="numeric"
              min="0"
              value={form.stockQuantity}
              onChange={(e) => set("stockQuantity", e.target.value)}
              placeholder="Dejar vacío = sin límite"
            />
          </Field>

          {/* Categoría */}
          <Field label="CATEGORÍA *">
            <select
              className={`${inputClass} bg-black`}
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              required
            >
              {categories.length === 0 && (
                <option value="" disabled>
                  CARGANDO...
                </option>
              )}
              {categories.length > 0 && !form.category && (
                <option value="" disabled>
                  — SELECCIONÁ UNA CATEGORÍA —
                </option>
              )}
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c.toUpperCase()}
                </option>
              ))}
            </select>
          </Field>

          {/* ── IMÁGENES ── */}
          <Field label="FOTOS DEL PRODUCTO (HASTA 3)">
            <div className="grid grid-cols-3 gap-3">
              {/* Imagen principal */}
              <MediaUploadSlot
                label="PRINCIPAL"
                previewUrl={form.imageUrl}
                isUploading={uploading === "main"}
                accept="image/*"
                inputRef={mainRef}
                onFileChange={handleFileChange({ kind: "main" })}
                onDrop={triggerDrop({ kind: "main" }, mainRef)}
                onRemove={() => set("imageUrl", "")}
              />

              {/* Imágenes adicionales */}
              {[0, 1].map((idx) => (
                <MediaUploadSlot
                  key={idx}
                  label={`FOTO ${idx + 2}`}
                  previewUrl={form.images[idx] ?? ""}
                  isUploading={uploading === idx}
                  accept="image/*"
                  inputRef={extraRefs[idx]}
                  onFileChange={handleFileChange({ kind: "extra", idx })}
                  onDrop={triggerDrop({ kind: "extra", idx }, extraRefs[idx])}
                  onRemove={() => {
                    setForm((f) => {
                      const imgs = [...f.images];
                      imgs.splice(idx, 1);
                      return { ...f, images: imgs };
                    });
                  }}
                />
              ))}
            </div>

            {/* URL manual */}
            <input
              className={`${inputClass} mt-2`}
              value={form.imageUrl}
              onChange={(e) => set("imageUrl", e.target.value)}
              placeholder="O pegá una URL para la imagen principal..."
            />
          </Field>

          {/* ── VIDEO ── */}
          <Field label="VIDEO CORTO DEL PRODUCTO (opcional)">
            <div className="grid grid-cols-1 gap-3">
              <MediaUploadSlot
                label="VIDEO"
                previewUrl={form.videoUrl}
                isUploading={uploading === "video"}
                accept="video/*"
                isVideo
                inputRef={videoRef}
                onFileChange={handleFileChange({ kind: "video" })}
                onDrop={triggerDrop({ kind: "video" }, videoRef)}
                onRemove={() => set("videoUrl", "")}
              />
            </div>
            <p className="text-[10px] tracking-widest text-white/20 mt-1.5">
              MP4, MOV, WEBM — máx. 50MB. Se mostrará en la ficha del producto.
            </p>
          </Field>

          {/* Tallas */}
          <Field label="TALLAS">
            <div className="flex gap-2 flex-wrap">
              {ALL_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  className={`text-xs tracking-widest px-4 py-2.5 border transition-colors ${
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
          <div className="flex gap-6 flex-wrap">
            <Toggle
              active={form.inStock}
              label="EN STOCK"
              onToggle={() => set("inStock", !form.inStock)}
            />
            <Toggle
              active={form.featured}
              label="DESTACADO"
              onToggle={() => set("featured", !form.featured)}
            />
          </div>

          {error && (
            <p className="text-xs tracking-widest text-red-400">{error}</p>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2 pb-8">
            <button
              type="submit"
              disabled={saving}
              className="bg-white text-black text-xs tracking-[0.4em] px-8 py-4 font-bold hover:bg-white/80 transition-colors disabled:opacity-50 w-full sm:w-auto"
            >
              {saving
                ? "GUARDANDO..."
                : isNew
                ? "CREAR PRODUCTO"
                : "GUARDAR CAMBIOS"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/products")}
              className="border border-white/20 text-white text-xs tracking-[0.3em] px-8 py-4 hover:border-white transition-colors w-full sm:w-auto"
            >
              CANCELAR
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

/* ── SUB-COMPONENTS ── */

function Toggle({
  active,
  label,
  onToggle,
}: {
  active: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <button
        type="button"
        onClick={onToggle}
        className={`w-10 h-5 border transition-colors relative shrink-0 ${
          active ? "bg-white border-white" : "border-white/30"
        }`}
      >
        <span
          className={`absolute top-0.5 transition-all w-4 h-4 ${
            active ? "left-5 bg-black" : "left-0.5 bg-white/30"
          }`}
        />
      </button>
      <span className="text-xs tracking-widest text-white/60">{label}</span>
    </label>
  );
}

function MediaUploadSlot({
  label,
  previewUrl,
  isUploading,
  accept,
  isVideo = false,
  inputRef,
  onFileChange,
  onDrop,
  onRemove,
}: {
  label: string;
  previewUrl: string;
  isUploading: boolean;
  accept: string;
  isVideo?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: React.DragEvent) => void;
  onRemove: () => void;
}) {
  const hasMedia = Boolean(previewUrl);

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[10px] tracking-widest text-white/30">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={onFileChange}
      />
      <div
        className="border border-dashed border-white/30 hover:border-white/60 active:border-white transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 py-5 relative min-h-[90px]"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        {isUploading ? (
          <p className="text-[10px] tracking-widest text-white/40 animate-pulse">
            SUBIENDO...
          </p>
        ) : hasMedia ? (
          <>
            {isVideo ? (
              <video
                src={previewUrl}
                className="w-full max-h-24 object-cover"
                muted
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={previewUrl}
                alt="preview"
                className="w-20 h-20 object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            )}
            <p className="text-[10px] tracking-widest text-white/30">CAMBIAR</p>
          </>
        ) : (
          <>
            <span className="text-2xl text-white/20">{isVideo ? "▶" : "↑"}</span>
            <p className="text-[10px] tracking-widest text-white/30 text-center">
              {isVideo ? "SUBIR VIDEO" : "SUBIR"}
            </p>
          </>
        )}
      </div>
      {hasMedia && (
        <button
          type="button"
          onClick={onRemove}
          className="text-[10px] tracking-widest text-red-400/60 hover:text-red-400 text-center transition-colors"
        >
          ✕ QUITAR
        </button>
      )}
    </div>
  );
}
