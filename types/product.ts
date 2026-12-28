import type { ProductRow, ProductCategory } from "@/types/db";
import type { Shelf } from "@/lib/dimensions";

// 목록 카드에 필요한 컬럼만 뽑은 타입 (description, recommend_videos 등 긴 컬럼은 제외)
export type ProductCard = Pick<
  ProductRow,
  | "id"
  | "store"
  | "brand"
  | "name"
  | "category"
  | "price"
  | "stock"
  | "width_cm"
  | "depth_cm"
  | "height_cm"
  | "rating"
  | "review_count"
  | "tags"
  | "image_url"
> & { like_count?: number };

export type ProductSort = "latest" | "price_asc" | "price_desc" | "popular";

// getProducts에 넘기는 조건. 전부 선택이라 나중에 q(검색)·치수 필터를 늘려도 함수 모양이 안 바뀐다
export type GetProductsOptions = {
  brand?: string[];
  minPrice?: number;
  maxPrice?: number;
  shelf?: Shelf;
  category?: ProductCategory;
  sort?: ProductSort;
  page?: number;
  q?: string; // 검색어 (이름 + 태그)
  inStockOnly?: boolean; // true면 품절 상품 제외 (홈 추천용)
};
