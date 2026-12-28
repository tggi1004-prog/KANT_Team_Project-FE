import type { CartItem } from "@/types/cart";
import type { ProductCard } from "@/types/product";

export type CartAddition = { product: ProductCard; quantity: number };

export function mergeCart(
  current: CartItem[],
  additions: CartAddition[],
  mode: "add" | "ensure" = "add",
) {
  const items = new Map(current.map((i) => [i.id, i]));
  for (const { product, quantity } of additions) {
    const existing = items.get(product.id);
    const prior = existing?.quantity ?? 0;
    const total = mode === "ensure" ? quantity : prior + quantity;
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      total > Math.min(99, product.stock)
    ) {
      return {
        error: product.name + " · 재고 또는 최대 수량(99개)을 확인해 주세요.",
      };
    }
    if (mode === "ensure" && prior >= quantity) continue;
    items.set(product.id, {
      ...product,
      quantity: total,
      selected: existing?.selected ?? true,
    });
  }
  return { items: Array.from(items.values()) };
}
