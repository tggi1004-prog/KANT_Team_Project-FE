"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { CartItem } from "@/types/cart";
import type { ProductRow } from "@/types/db";

const CART_STORAGE_KEY = "cart";

// 장바구니 상태 및 기능을 관리하는 훅 (CartProvider 내부 전용) -dy
function useCartState() {
    const [carts, setCarts] = useState<CartItem[]>([]);

    // 처음 한 번: 저장된 장바구니 불러오기
    useEffect(() => {
          const saved = localStorage.getItem(CART_STORAGE_KEY);
          if (saved) setCarts(JSON.parse(saved));
    }, []);

    // 장바구니가 바뀔 때마다 저장
    useEffect(() => {
          localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carts));
    }, [carts]);

    // 상품을 장바구니에 추가하는 함수 -dy
    function addToCart(product: ProductRow) {
          setCarts((prev) => {
                  const existingItem = prev.find((cartitem) => product.id === cartitem.id);
                  // 이미 담긴 상품이면 수량만 +1 (재고보다 많이 담기지 않도록 제한)
                  if (existingItem) {
                            if (existingItem.quantity >= product.stock) return prev;
                            return prev.map((cartitem) =>
                                        product.id === cartitem.id
                                                        ? { ...cartitem, quantity: cartitem.quantity + 1 }
                                          : cartitem,
                                                    );
                  }
                  // 처음 담는 상품이면 새 항목으로 추가
                  return [...prev, { ...product, quantity: 1, selected: true }];
          });
    }

    // id가 일치하는 항목만 제외하고 장바구니 갱신
    function removeFromCart(id: ProductRow["id"]) {
          setCarts((prev) => prev.filter((cartitem) => id !== cartitem.id));
    }

    function changeQuantity(id: ProductRow["id"], amount: number) {
          setCarts((prev) =>
                  prev.map((cartitem) => {
                            if (id !== cartitem.id) return cartitem;
                            return {
                                        ...cartitem,
                                        // 1 이상, 재고 이하로 제한
                                        quantity: Math.min(
                                                      cartitem.stock,
                                                      Math.max(1, cartitem.quantity + amount),
                                                    ),
                            };
                  }),
                       );
    }

    function toggleSelected(id: ProductRow["id"]) {
          setCarts((prev) =>
                  prev.map((cartitem) =>
                            id === cartitem.id
                                     ? { ...cartitem, selected: !cartitem.selected }
                              : cartitem,
                                 ),
                       );
    }

    const selectedTotal = carts
      .filter((item) => item.selected)
      .reduce((sum, item) => sum + item.price * item.quantity, 0);

    function toggleAll() {
          setCarts((prev) => {
                  const isAllSelected =
                            prev.length > 0 && prev.every((item) => item.selected);
                  return prev.map((item) => ({ ...item, selected: !isAllSelected }));
          });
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

const CartContext = createContext<ReturnType<typeof useCartState> | null>(
    null,
  );

// 앱 전체에서 장바구니 상태를 공유하기 위한 Provider -dy
export function CartProvider({ children }: { children: ReactNode }) {
    const value = useCartState();
    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error("useCart는 CartProvider 안에서만 쓸 수 있어요");
    return ctx;
}
