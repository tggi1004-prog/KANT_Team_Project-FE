import type { PackageProduct, UnavailableReason } from "@/types/package";

export const UNAVAILABLE_LABELS: Record<UnavailableReason, string> = {
  sold_out: "품절",
  discontinued: "판매 중단",
};

export const PACKAGE_LIMITS = {
  nameMax: 40,
  descriptionMax: 200,
  kindsMax: 30,
  quantityMin: 1,
  quantityMax: 99,
} as const;

export function unavailableReason(
  product: Pick<PackageProduct, "stock" | "sale_status">,
): UnavailableReason | null {
  if (product.sale_status !== "on_sale") return "discontinued";
  if (product.stock === 0) return "sold_out";
  return null;
}

export function summarizeLines(
  lines: { product: Pick<PackageProduct, "price" | "stock" | "sale_status">; quantity: number }[],
) {
  let total = 0;
  let itemCount = 0;
  let kindCount = 0;
  for (const { product, quantity } of lines) {
    if (quantity <= 0 || unavailableReason(product)) continue;
    total += product.price * quantity;
    itemCount += quantity;
    kindCount += 1;
  }
  return { total, itemCount, kindCount };
}

export function packageSharePath(id: string) {
  return `/packages/${id}`;
}
