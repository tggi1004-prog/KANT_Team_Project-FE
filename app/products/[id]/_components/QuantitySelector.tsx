"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

// 상품 데이터 타입
import type { ProductRow } from "@/types/db";

// 김도연 님의 장바구니 공통 컴포넌트
// CartProvider 및 선택 수량 연동 완료 후 사용
// import AddToCartButton from "@/components/cart/AddToCartButton";

type Props = {
  product: ProductRow;
};

export default function QuantitySelector({ product }: Props) {
  // 상품 최초 선택 수량은 1개로 설정
  const [quantity, setQuantity] = useState(1);

  // DB 장바구니 수량 제한과 실제 재고 수량 중 작은 값 사용
  const maxQuantity = Math.min(product.stock, 99);

  // 재고가 변경되어도 최대 구매 가능 수량을 초과하지 않도록 처리
  const selectedQuantity = Math.min(quantity, maxQuantity);

  // 판매 상태와 재고를 기준으로 품절 여부 확인
  const isSoldOut = product.stock <= 0 || product.sale_status !== "on_sale";

  // 상품 단가와 선택 수량을 곱하여 총금액 계산
  const totalPrice = product.price * selectedQuantity;

  // 수량 감소 시 최소 1개 유지
  function decreaseQuantity() {
    setQuantity(Math.max(1, selectedQuantity - 1));
  }

  // 수량 증가 시 최대 구매 가능 수량 이하로 제한
  function increaseQuantity() {
    setQuantity(Math.min(maxQuantity, selectedQuantity + 1));
  }

  // 품절 상품은 수량 선택 및 구매 영역을 표시하지 않음
  if (isSoldOut) {
    return (
      <div className="rounded-lg bg-muted py-4 text-center font-bold text-destructive">
        품절된 상품입니다.
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-6 border-t border-border pt-6">
      {/* 수량 선택 영역 */}
      <div className="flex items-center justify-between">
        <span className="font-semibold">수량</span>
        <div className="flex items-center overflow-hidden rounded-lg border border-border bg-card">
          {/* 수량이 1개인 경우 감소 버튼 비활성화 */}
          <button type="button" aria-label="수량 감소" onClick={decreaseQuantity}
            disabled={selectedQuantity <= 1}
            className="flex size-10 cursor-pointer items-center justify-center hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30">
            <Minus size={17} />
          </button>

          {/* 현재 선택한 수량 표시 */}
          <output aria-label="선택 수량" className="min-w-12 text-center font-semibold">
            {selectedQuantity}
          </output>

          {/* 최대 구매 가능 수량에 도달하면 증가 버튼 비활성화 */}
          <button type="button" aria-label="수량 증가" onClick={increaseQuantity}
            disabled={selectedQuantity >= maxQuantity}
            className="flex size-10 cursor-pointer items-center justify-center hover:bg-muted disabled:cursor-not-allowed disabled:opacity-30">
            <Plus size={17} />
          </button>
        </div>
      </div>

      {/* 수량 변경에 따른 총 상품 금액 표시 */}
      <div className="flex items-center justify-between">
        <span className="font-semibold">총 상품 금액</span>
        <strong aria-live="polite" className="text-2xl font-bold text-secondary">
          {totalPrice.toLocaleString("ko-KR")}원
        </strong>
      </div>

      {/* 김도연 님의 장바구니 담기 컴포넌트 연결 위치 */}
      {/*
        현재 공통 컴포넌트 사용 방식

        <AddToCartButton product={product} />

        선택 수량 전달 기능 추가 후 사용할 방식

        <AddToCartButton
          product={product}
          quantity={selectedQuantity}
        />
      */}

      {/* 공통 컴포넌트 연결 전까지 위치만 표시 */}
      <div className="rounded-md border border-dashed border-border bg-muted px-5 py-4 text-center text-sm text-muted-foreground">
        장바구니 담기 영역
      </div>
    </section>
  );
}
