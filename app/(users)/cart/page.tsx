"use client";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { useState } from "react";

export default function CartPage() {
  const {
    carts,
    removeFromCart,
    changeQuantity,
    toggleSelected,
    selectedTotal,
    toggleAll,
    removeSelected,
  } = useCart();

  function handleRemoveSelected() {
    const confirmed = window.confirm("선택 상품을 모두 삭제할까요?");
    if (confirmed) {
      removeSelected();
    }
  }

  const isAllSelected =
    carts.length > 0 && carts.every((item) => item.selected);
  const hasSelected = carts.some((item) => item.selected);

  const totalCount = carts.length;
  const selectedCount = carts.filter((item) => item.selected).length;

  const [budget, setBudget] = useState(200000);

  const rate = budget === 0 ? 0 : (selectedTotal / budget) * 100;

  const shown = rate > 100 ? 100 : rate;

  return (
    <div className="flex flex-1 flex-col">
      <div className="w-full max-w-6xl mx-auto px-4 py-6 sm:p-8 ">
        <h1 className="text-3xl sm:text-4xl font-bold  text-primary">장바구니</h1>
        <p className="mt-1 text-sm font-bold text-primary">
          나의 작은 공간을 채워보세요
        </p>
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-10 lg:items-start mt-6">
          <div className="min-w-0 lg:flex-1 bg-card border border-border rounded-xl p-4 sm:p-7 shadow-sm ">
            <div className="flex items-center justify-between bg-muted/40 border-b border-border -mx-4 -mt-4 sm:-mx-7 sm:-mt-7 px-4 sm:px-7 py-3 mb-2 rounded-t-xl">
              <label className="flex items-center gap-2 font-semibold">
                {/* 전체 선택/해제 체크박스 */}
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={toggleAll}
                  className="accent-emerald-900  "
                />
                전체 선택({selectedCount}/{totalCount})
              </label>
              <button
                type="button"
                onClick={handleRemoveSelected}
                disabled={!hasSelected}
                className="underline text-sm font-semibold disabled:opacity-40"
              >
                선택 삭제
              </button>
            </div>
            {/* 장바구니가 비어있으면 안내 문구, 있으면 목록 렌더링 */}
            {carts.length === 0 ? (
              <p>장바구니가 비어있습니다</p>
            ) : (
              <div className="lg:max-h-96 lg:overflow-y-auto lg:pr-5 font-semibold">
                {/* 상품 하나씩 반복 렌더링 */}
                {carts.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-3 sm:gap-4 py-4 sm:py-5 border-b border-border last:border-b-0"
                  >
                    <input
                      type="checkbox"
                      aria-label={item.name+" 선택"}
                      checked={item.selected}
                      onChange={() => toggleSelected(item.id)}
                      className="accent-emerald-900"
                    />

                    <div className="w-16 sm:w-20 shrink-0 relative aspect-square rounded-2xl overflow-hidden">
                      {item.image_url ? (
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                          이미지 없음
                        </div>
                      )}
                    </div>
                    <Link href={`/products/${item.id}`} className="min-w-0 basis-[calc(100%-6.5rem)] sm:basis-0 flex-1 hover:underline">{item.name}</Link>
                    <div className="ml-auto sm:ml-0 flex items-center gap-2 border border-border rounded-2xl px-2 sm:px-4 py-1">
                      <button aria-label={item.name+" 수량 줄이기"} className="size-11" onClick={() => changeQuantity(item.id, -1)}>
                        -
                      </button>
                      <span className="w-5 text-center">{item.quantity}</span>
                      <button aria-label={item.name+" 수량 늘리기"} className="size-11" onClick={() => changeQuantity(item.id, 1)}>
                        +
                      </button>
                    </div>
                    <span className="sm:w-24 text-right">
                      {(item.price * item.quantity).toLocaleString()}원
                    </span>
                    <button
                      aria-label={item.name+" 삭제"} className="size-11 text-stone-600"
                      onClick={() => removeFromCart(item.id)}
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="w-full lg:w-80 lg:shrink-0 bg-card border border-border rounded-xl p-5 sm:p-7 shadow-sm ">
            <h2 className="bg-muted/40 border-b border-border -mx-5 -mt-5 sm:-mx-7 sm:-mt-7 px-5 sm:px-7 py-3 mb-3 text-xl font-bold rounded-t-xl">주문 요약</h2>
            <div className="border-t border-border flex items-center justify-between pt-3">
              <span>선택된 상품</span>
              <span>{selectedCount}종</span>
            </div>
            <div className="mb-3 flex items-center justify-between pt-2">
              <span>상품 금액</span>
              <span>{selectedTotal.toLocaleString()}원</span>
            </div>
            <div className="border-t border-border flex items-center justify-between pt-2 text-lg font-bold text-primary">
              <span>총 주문 금액</span>
              <span>{selectedTotal.toLocaleString()}원</span>
            </div>

            <div className="mt-3 border border-border rounded-lg p-3 -mx-3 bg-muted/20">
              <div className="flex items-center gap-0.5 font-bold text-sm">
                <span>예산 설정</span>
                <input
                  className="w-20 text-right bg-transparent"
                  type="number"
                  value={budget === 0 ? "" : budget}
                  onChange={(m) => setBudget(Number(m.target.value))}
                />
                <span>원</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                  {/* selectedTotal가 budget보다 크면 빨강 아니면 갈색 */}
                  <div
                    className={`h-full ${selectedTotal > budget ? "bg-red-600" : "bg-amber-800"}`}
                    style={{ width: `${shown}%` }}
                  ></div>
                </div>
                <span className="rounded-full px-1 text-xs bg-amber-600/20 text-amber-800">
                  {Math.round(shown)}%
                </span>
              </div>
              <p className="text-sm text-stone-700">
                {selectedTotal.toLocaleString()}원 / {budget.toLocaleString()}원
              </p>
            </div>

            {hasSelected ? (
              <Link
                href="/checkout"
                className="mt-4 block text-center bg-primary text-white rounded-lg py-3"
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
            <div>
              <Link
                href="/products"
                className="mt-2 block text-center text-primary rounded-lg py-3 text-sm underline"
              >
                계속 둘러보기
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Image
        src="/images/ui/cart.webp"
        alt="장식 이미지"
        width={2172}
        height={260}
        className="w-full h-auto mt-auto mix-blend-multiply"
      />
    </div>
  );
}
