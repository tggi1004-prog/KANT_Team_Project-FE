import type { ProductCard } from "@/types/product";

export async function productsAt(
  source: string,
  signal?: AbortSignal,
): Promise<ProductCard[]> {
  const response = await fetch(source, { signal, cache: "no-store" });
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
export function productsById(ids: number[], signal?: AbortSignal) {
  return productsAt("/products/storage-options?ids=" + ids.join(","), signal);
}
