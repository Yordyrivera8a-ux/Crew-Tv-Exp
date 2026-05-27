import { useQuery } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

export interface ShopifyImage {
  url: string;
  altText: string | null;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  price: { amount: string; currencyCode: string };
  compareAtPrice: { amount: string; currencyCode: string } | null;
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  images: ShopifyImage[];
  variants: ShopifyVariant[];
  collections: { handle: string; title: string }[];
}

export interface ShopifyCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImage | null;
  productsCount: number;
}

export function useShopifyCollections() {
  return useQuery<ShopifyCollection[]>({
    queryKey: ["shopify", "collections"],
    queryFn: () => apiFetch<ShopifyCollection[]>("/api/shopify/collections"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useShopifyProducts(collection?: string, q?: string) {
  return useQuery<ShopifyProduct[]>({
    queryKey: ["shopify", "products", collection ?? "", q ?? ""],
    queryFn: () => {
      const params = new URLSearchParams();
      if (collection) params.set("collection", collection);
      if (q) params.set("q", q);
      const qs = params.toString();
      return apiFetch<ShopifyProduct[]>(`/api/shopify/products${qs ? `?${qs}` : ""}`);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useShopifyProduct(handle: string) {
  return useQuery<ShopifyProduct>({
    queryKey: ["shopify", "product", handle],
    queryFn: () => apiFetch<ShopifyProduct>(`/api/shopify/products/${handle}`),
    enabled: !!handle,
    staleTime: 5 * 60 * 1000,
  });
}

export function getProductPrice(product: ShopifyProduct): number {
  const v = product.variants[0];
  if (!v) return 0;
  return parseFloat(v.price.amount);
}

export function getProductComparePrice(product: ShopifyProduct): number | null {
  const v = product.variants[0];
  if (!v?.compareAtPrice) return null;
  return parseFloat(v.compareAtPrice.amount);
}

export function isProductAvailable(product: ShopifyProduct): boolean {
  return product.variants.some((v) => v.availableForSale);
}

export function getProductSizes(product: ShopifyProduct): string[] {
  const sizes = new Set<string>();
  product.variants.forEach((v) => {
    v.selectedOptions.forEach((o) => {
      if (o.name.toLowerCase() === "size" || o.name.toLowerCase() === "talle") {
        sizes.add(o.value);
      }
    });
  });
  return Array.from(sizes);
}

export function getProductColors(product: ShopifyProduct): string[] {
  const colors = new Set<string>();
  product.variants.forEach((v) => {
    v.selectedOptions.forEach((o) => {
      if (o.name.toLowerCase() === "color" || o.name.toLowerCase() === "colour") {
        colors.add(o.value);
      }
    });
  });
  return Array.from(colors);
}

export function getProductCategory(product: ShopifyProduct): string {
  if (product.collections.length > 0) return product.collections[0].title;
  if (product.productType) return product.productType;
  return "CREW";
}
