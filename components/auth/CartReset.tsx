"use client";

import { useEffect } from "react";

const GUEST = "guest";

// CartProvider가 사용하는 cart에는 현재 사용자의 장바구니만 넣는다.
export default function CartReset({ userId }: { userId: string | null }) {
  useEffect(() => {
    const previousUser = localStorage.getItem("cartUserId");
    const currentUser = userId ?? GUEST;

    // 같은 사용자가 새로고침하면 가장 최근에 담은 상품을 그대로 유지한다.
    if (previousUser === currentUser) return;

    // 로그아웃하거나 계정을 바꾸기 전에 이전 회원의 상품, 수량, 선택 상태를 저장한다.
    // 장바구니를 비운 경우에도 빈 배열로 덮어써서 삭제한 상품이 되살아나지 않게 한다.
    if (previousUser && previousUser !== GUEST) {
      const cart = localStorage.getItem("cart") ?? "[]";
      localStorage.setItem(`cart_${previousUser}`, cart);
    }

    // 비회원 상품은 회원에게 넘기지 않는다. 저장된 내역이 없는 회원도 빈 상태로 시작한다.
    const savedCart = userId ? localStorage.getItem(`cart_${userId}`) : null;
    localStorage.setItem("cart", savedCart ?? "[]");
    localStorage.setItem("cartUserId", currentUser);

    // CartProvider가 새 사용자의 장바구니를 다시 읽도록 화면을 새로고침한다.
    window.location.reload();
  }, [userId]);

  return null;
}
