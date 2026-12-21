"use client";

import { useCart } from "./useCart";
import type { ProductRow } from "@/types/db";

export default function AddToCartButton({ product }: { product: ProductRow }) {
  const { addToCart } = useCart();
  const isSoldOut = product.stock <= 0 || product.sale_status !== "on_sale";

  return (
    <button onClick={() => addToCart(product)} disabled={isSoldOut}>
      {isSoldOut ? "품절" : "장바구니 담기"}
    </button>
  );
}
