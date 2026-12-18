"use client";

import { useState } from "react";
import type { CartItem, Product } from "@/types/cart";

// 장바구니 상태 및 기능을 관리하는 커스텀 훅 -dy
export function useCart() {
  // 장바구니 상태를 빈 배열로 초기화 -dy
  const [carts, setCarts] = useState<CartItem[]>([]);

  // 상품을 장바구니에 추가하는 함수 -dy
  function addToCart(product: Product) {
    const result = carts.find((cartitem) => product.id === cartitem.id);
    if     
  }
}
