"use client";

import { useCart } from "./CartProvider";
import type { ProductCard } from "@/types/product";

export default function AddToCartButton({ product }: { product: ProductCard }) {
  const { addToCart } = useCart();
  const isSoldOut = product.stock <= 0;

  function handleClick() {
    addToCart(product);
    alert("장바구니에 담았어요");
  }

  return (
    <button onClick={handleClick} disabled={isSoldOut}>
      {isSoldOut ? "품절" : "장바구니 담기"}
    </button>
  );
}
