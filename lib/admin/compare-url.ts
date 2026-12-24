// A-08 브랜드 비교 화면의 주소. 고른 조건을 주소에 담아 즐겨찾기나 공유로 다시 열 수 있게 한다.
// 예: /admin/products/compare?brands=다이소,이케아&range=30d&category=storage
import type { ProductCategory } from "@/types/db";

export const MAX_BRANDS = 4;

export type CompareRange = "today" | "7d" | "30d";
export type CompareQuery = {
  brands: string[];
  range: CompareRange;
  category?: ProductCategory;
};

export function compareHref({ brands, range, category }: CompareQuery) {
  const query = new URLSearchParams({ brands: brands.join(","), range });
  if (category) query.set("category", category);
  return `/admin/products/compare?${query}`;
}
