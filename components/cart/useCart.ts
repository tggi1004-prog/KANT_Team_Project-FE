"use client";

import { useState } from "react";
import type { CartItem } from "@/types/cart";
import type { ProductRow } from "@/types/db";

// 장바구니 상태 및 기능을 관리하는 커스텀 훅 -dy
export function useCart() {
  // 장바구니 상태를 빈 배열로 초기화 -dy
  const [carts, setCarts] = useState<CartItem[]>([]);

  // 상품을 장바구니에 추가하는 함수 -dy
  function addToCart(product: ProductRow) {
    const existingItem = carts.find((cartitem) => product.id === cartitem.id);
    // 이미 담긴 상품이면 수량만 +1
    if (existingItem) {
      setCarts(
        carts.map((cartitem) => {
          if (product.id === cartitem.id) {
            return { ...cartitem, quantity: cartitem.quantity + 1 };
          } else {
            return cartitem;
          }
        }),
      );
    }
    // 처음 담는 상품이면 새 항목으로 추가
    else {
      setCarts([...carts, { ...product, quantity: 1, selected: true }]);
    }
  }
  // id가 일치하는 항목만 제외하고 장바구니 갱신
  function removeFromCart(id: ProductRow["id"]) {
    setCarts(carts.filter((cartitem) => id !== cartitem.id));
  }

  function changeQuantity(id: ProductRow["id"], amount: number) {
    setCarts(
      carts.map((cartitem) => {
        if (id === cartitem.id)
          return {
            ...cartitem,
            quantity: Math.max(1, cartitem.quantity + amount),
          };
        else {
          return cartitem;
        }
      }),
    );
  }
  function toggleSelected(id: ProductRow["id"]) {
    setCarts(
      carts.map((cartitem) => {
        if (id === cartitem.id) {
          return { ...cartitem, selected: !cartitem.selected };
        } else {
          return cartitem;
        }
      }),
    );
  }
  const selectedTotal = carts
    .filter((item) => item.selected)
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  function toggleAll() {
    const isAllSelected = carts.every((item) => item.selected);
    setCarts(
      carts.map((item) => {
        return { ...item, selected: !isAllSelected };
      }),
    );
  }
  // 상태값과 조작 함수들을 밖으로 내보냄
  return {
    carts,
    addToCart,
    removeFromCart,
    changeQuantity,
    toggleSelected,
    selectedTotal,
    toggleAll,
  };
}
