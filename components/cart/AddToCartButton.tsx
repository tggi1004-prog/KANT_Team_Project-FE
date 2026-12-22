"use client";

import { useCart } from "./CartProvider";
import type { ProductRow } from "@/types/db";

export default function AddToCartButton({ product }: { product: ProductRow }) {
    const { addToCart } = useCart();
    const isSoldOut = product.stock <= 0 || product.sale_status !== "on_sale";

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
