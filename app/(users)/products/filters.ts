import { salesFilters } from "@/lib/sales";
import type { ProductCategory } from "@/types/db";
import type { ProductSort } from "@/types/product";
import { parseShelf } from "@/lib/dimensions";
export const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: "storage", label: "수납" },
  { value: "kitchen", label: "주방" },
  { value: "lighting", label: "조명" },
  { value: "furniture", label: "가구" },
  { value: "bath-cleaning", label: "욕실·청소" },
  { value: "living", label: "생활" },
  { value: "fabric", label: "패브릭" },
];
export const SORTS: ProductSort[] = [
  "latest",
  "price_asc",
  "price_desc",
  "popular",
];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function productFilters(
  params: Record<string, string | string[] | undefined>,
) {
  const q = first(params.q)?.trim().slice(0, 50) || undefined;
  const category = CATEGORIES.find(
    (c) => c.value === first(params.category),
  )?.value;
  const sort = SORTS.find((s) => s === first(params.sort));

  return {
    q,
    category,
    sort,
    shelf: parseShelf(params),
    ...salesFilters(params),
  };
}

export type ProductFilters = ReturnType<typeof productFilters>;

export function listHref(
  conditions: Record<string, string | number | string[] | undefined>,
  path = "/products",
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(conditions)) {
    if (Array.isArray(value)) value.forEach((v) => query.append(key, v));
    else if (value !== undefined) query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
