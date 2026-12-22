"use client";

import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";

export default function CartPage() {
  const {
    carts,
    removeFromCart,
    changeQuantity,
    toggleSelected,
    selectedTotal,
    toggleAll,
  } = useCart();

  const isAllSelected =
    carts.length > 0 && carts.every((item) => item.selected);
  const hasSelected = carts.some((item) => item.selected);

  const totalCount = carts.length;
  const selectedCount = carts.filter((item) => item.selected).length;

  return (
    <div className="max-w-6xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">장바구니</h1>

      <div className="flex gap-10 items-start">
        <div className="flex-1">
          <div className="flex items-center justify-between border-b-2 border-gray-900 pb-4">
            <label className="flex items-center gap-2">
              {/* 전체 선택/해제 체크박스 */}
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={toggleAll}
              />
              전체 선택({selectedCount}/{totalCount})
            </label>
          </div>
          {/* 장바구니가 비어있으면 안내 문구, 있으면 목록 렌더링 */}
          {carts.length === 0 ? (
            <p>장바구니가 비어있습니다</p>
          ) : (
            // 상품 하나씩 반복 렌더링
            carts.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 py-5 border-b border-gray-200"
              >
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => toggleSelected(item.id)}
                />
                <span className="flex-1">{item.name}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => changeQuantity(item.id, -1)}>-</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => changeQuantity(item.id, 1)}>+</button>
                </div>
                <span className="w-24 text-right">
                  {(item.price * item.quantity).toLocaleString()}원
                </span>
                <button onClick={() => removeFromCart(item.id)}>삭제</button>
              </div>
            ))
          )}
        </div>

        <div className="w-80 bg-white border border-gray-200 rounded-xl p-7">
          <p className="text-lg font-bold text-stone-800 ">
            합계: {selectedTotal.toLocaleString()}원
          </p>
          {hasSelected ? (
            <Link
              href="/checkout"
              className="mt-4 block text-center bg-stone-900 text-white rounded-lg py-3"
            >
              주문하기
            </Link>
          ) : (
            <button
              disabled
              className="mt-4 block w-full text-center bg-gray-300 text-white rounded-lg py-3"
            >
              주문하기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
