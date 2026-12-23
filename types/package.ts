import type { ProductRow } from "@/types/db";

export type PackageProduct = Pick<
  ProductRow,
  | "id"
  | "store"
  | "brand"
  | "name"
  | "category"
  | "price"
  | "stock"
  | "sale_status"
  | "image_url"
> &
  Partial<Pick<ProductRow, "width_cm" | "depth_cm" | "height_cm" | "rating" | "review_count" | "tags">>;

export type PackageLine = {
  product: PackageProduct;
  quantity: number;
};

export type PackageView = {
  id: string;
  name: string;
  description: string;
  isOfficial: boolean;
  authorId: string;
  authorNickname: string;
  likeCount: number;
  likedByMe: boolean;
  isMine: boolean;
  lines: PackageLine[];
  createdAt: Date;
  updatedAt: Date;
};

export type PackageSort = "latest" | "popular";

export type PackageListOptions = {
  official: boolean;
  sort?: PackageSort;
};

export type PackageInputLine = {
  productId: number;
  quantity: number;
};

export type PackageInput = {
  name: string;
  description: string;
  isOfficial: boolean;
  lines: PackageInputLine[];
};

export type PackageErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "invalid"
  | "unavailable";

export type PackageResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: PackageErrorCode; message: string };

export type UnavailableReason = "sold_out" | "discontinued";
