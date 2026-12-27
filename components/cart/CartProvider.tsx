"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { CartItem } from "@/types/cart";
import type { ProductCard } from "@/types/product";
import { DEFAULT_BUDGET } from "@/lib/budget";

const CART_STORAGE_KEY = "cart";
const BUDGET_STORAGE_KEY = "budget";

// 장바구니 상태 및 기능을 관리하는 훅 (CartProvider 내부 전용)
function useCartState() {
  const [carts, setCarts] = useState<CartItem[]>([]);
  // 바텀 시트와 장바구니 게이지가 함께 쓰는 예산
  const [budget, setBudget] = useState(DEFAULT_BUDGET);
  const [isLoaded, setIsLoaded] = useState(false);

  // 처음 한 번: 저장된 장바구니 불러오기
  useEffect(() => {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (saved) setCarts(JSON.parse(saved));
    const savedBudget = Number(localStorage.getItem(BUDGET_STORAGE_KEY));
    if (savedBudget > 0) setBudget(savedBudget);
    setIsLoaded(true);
  }, []);

  // 장바구니가 바뀔 때마다 저장
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carts));
    }
  }, [carts, isLoaded]);

  // 예산이 바뀔 때마다 저장
  useEffect(() => {
    if (isLoaded) localStorage.setItem(BUDGET_STORAGE_KEY, String(budget));
  }, [budget, isLoaded]);

  // 상품을 장바구니에 추가하는 함수
  function addToCart(product: ProductCard) {
    setCarts((prev) => {
      const existingItem = prev.find((cartitem) => product.id === cartitem.id);
      if (existingItem) {
        if (
          existingItem.quantity >= product.stock ||
          existingItem.quantity >= 99
        )
          return prev;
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
  function removeFromCart(id: ProductCard["id"]) {
    setCarts((prev) => prev.filter((cartitem) => id !== cartitem.id));
  }
  // 선택된것은 삭제 아닌것은 남김
  function removeSelected() {
    setCarts((prev) => prev.filter((cartitem) => !cartitem.selected));
  }

  function changeQuantity(id: ProductCard["id"], amount: number) {
    setCarts((prev) =>
      prev.map((cartitem) => {
        if (id !== cartitem.id) return cartitem;
        return {
          ...cartitem,
          quantity: Math.min(
            99,
            cartitem.stock,
            Math.max(1, cartitem.quantity + amount),
          ),
        };
      }),
    );
  }

  function toggleSelected(id: ProductCard["id"]) {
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
    removeSelected,
    budget,
    setBudget,
  };
}

const CartContext = createContext<ReturnType<typeof useCartState> | null>(null);

// 앱 전체에서 장바구니 상태를 공유하기 위한 Provider
export function CartProvider({ children }: { children: ReactNode }) {
  const value = useCartState();
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart는 CartProvider 안에서만 쓸 수 있어요");
  return ctx;
}
