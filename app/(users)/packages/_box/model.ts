import { PACKAGE_LIMITS, summarizeLines, unavailableReason, UNAVAILABLE_LABELS } from "@/lib/package-total";
import type { ProductCategory } from "@/types/db";
import type { PackageInput, PackageLine, PackageProduct, PackageSort, PackageView } from "@/types/package";

export type Qty = Record<number, number>;

export type Viewer = { id: string; isAdmin: boolean } | null;

export type Draft = {
  name: string;
  description: string;
  isOfficial: boolean;
  qty: Qty;
};

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  storage: "수납",
  kitchen: "주방",
  "bath-cleaning": "욕실·청소",
  lighting: "조명",
  furniture: "가구",
  living: "생활",
  fabric: "패브릭",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ProductCategory[];

export function reasonLabel(product: Pick<PackageProduct, "stock" | "sale_status">) {
  const reason = unavailableReason(product);
  return reason ? UNAVAILABLE_LABELS[reason] : null;
}

export function clampQty(qty: number) {
  return Math.max(0, Math.min(PACKAGE_LIMITS.quantityMax, Math.round(qty)));
}

export function withQty(qty: Qty, id: number, next: number): Qty {
  const copy = { ...qty };
  const q = clampQty(next);
  if (q === 0) delete copy[id];
  else copy[id] = q;
  return copy;
}

export function linesOf(qty: Qty, products: PackageProduct[]): PackageLine[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return Object.entries(qty).flatMap(([id, quantity]) => {
    const product = byId.get(Number(id));
    return product && quantity > 0 ? [{ product, quantity }] : [];
  });
}

export function summarize(lines: PackageLine[]) {
  return summarizeLines(lines);
}

export function sortPackages(list: PackageView[], sort: PackageSort) {
  return [...list].sort((a, b) => {
    if (sort === "popular" && a.likeCount !== b.likeCount) return b.likeCount - a.likeCount;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export function parseSort(value: string | string[] | undefined): PackageSort {
  return value === "popular" ? "popular" : "latest";
}

export function emptyDraft(): Draft {
  return { name: "", description: "", isOfficial: false, qty: {} };
}

export function draftFrom(pkg: PackageView): Draft {
  return {
    name: pkg.name,
    description: pkg.description,
    isOfficial: pkg.isOfficial,
    qty: Object.fromEntries(pkg.lines.map((l) => [l.product.id, l.quantity])),
  };
}

export function toInput(draft: Draft): PackageInput {
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    isOfficial: draft.isOfficial,
    lines: Object.entries(draft.qty)
      .filter(([, q]) => q > 0)
      .map(([id, quantity]) => ({ productId: Number(id), quantity })),
  };
}

export function draftProblem(draft: Draft, products: PackageProduct[]): string | null {
  if (!draft.name.trim()) return "패키지 이름을 적어 주세요.";
  const lines = linesOf(draft.qty, products);
  if (lines.length === 0) return "물건을 한 종류 이상 담아 주세요.";
  if (lines.length > PACKAGE_LIMITS.kindsMax) return `한 상자에는 ${PACKAGE_LIMITS.kindsMax}종까지 담을 수 있어요.`;
  const blocked = lines.find((l) => unavailableReason(l.product));
  if (blocked) return `${blocked.product.name}은(는) ${reasonLabel(blocked.product)}이라 담을 수 없어요. 빼 주세요.`;
  return null;
}
