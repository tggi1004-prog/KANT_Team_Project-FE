"use client";

import { useState, useTransition } from "react";
import { Heart, Minus, Plus } from "lucide-react";
import type { ProductRow } from "@/types/db";
import { useCart } from "@/components/cart/CartProvider";
import { BudgetBar } from "@/components/cart/BudgetBar";
import AddToCartButton from "@/components/cart/AddToCartButton";
import { saveProductLike } from "../actions";

const won = (amount: number) => amount.toLocaleString("ko-KR") + "원";

type Props = { product: ProductRow; liked: boolean; likeCount: number };

export default function QuantitySelector({ product, liked, likeCount }: Props) {
  const { carts, changeQuantity } = useCart();
  const [draft, setDraft] = useState("1");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // 이미 담은 수량까지 합쳐 재고와 장바구니의 99개 제한을 넘지 않게 한다.
  const existing = carts.find((item) => item.id === product.id);
  const inCart = existing?.quantity ?? 0;
  const soldOut = product.stock < 1 || product.sale_status !== "on_sale";
  const limit = soldOut
    ? 0
    : Math.max(
        0,
        Math.min(99, product.stock, existing?.stock ?? product.stock) - inCart,
      );
  const quantity = Math.min(limit, Math.max(1, Number(draft) || 1));
  const total = product.price * quantity;
  // 장바구니에서 선택을 푼 상품은 더 담아도 합계에 들어가지 않는다.
  const adding = existing && !existing.selected ? 0 : total;

  // 다시 입력하는 동안에만 빈칸을 허용하고 포커스를 잃으면 유효한 수량으로 복원한다.
  function editQuantity(input: string) {
    if (!/^\d*$/.test(input)) return;
    setDraft(
      input === "" ? "" : String(Math.min(limit, Math.max(1, Number(input)))),
    );
  }

  function toggleLike() {
    setMessage("");
    startTransition(async () => {
      const error = await saveProductLike(product.id, !liked);
      setMessage(error || (liked ? "찜을 해제했어요." : "상품을 찜했어요."));
    });
  }

  return (
    <section className="grid gap-5 border-t border-border pt-5">
      {/* 품절이어도 수량 행을 유지한다. 한도가 0이면 증감 버튼이 모두 비활성화된다. */}
      {(soldOut || limit > 0) && (
        <div className="flex items-center justify-between">
          <label htmlFor="quantity" className="font-semibold">
            수량
          </label>
          <div className="flex items-center rounded-lg border border-border bg-card">
            <button
              type="button"
              aria-label="수량 감소"
              disabled={quantity <= 1}
              onClick={() => editQuantity(String(quantity - 1))}
              className="grid size-11 place-items-center disabled:opacity-30"
            >
              <Minus size={17} />
            </button>
            <input
              id="quantity"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              disabled={soldOut}
              value={soldOut ? 0 : draft === "" ? "" : quantity}
              aria-describedby={soldOut ? undefined : "quantity-limit"}
              onFocus={(event) => event.target.select()}
              onChange={(event) => editQuantity(event.target.value)}
              onBlur={() => setDraft(String(quantity))}
              className="w-12 bg-transparent text-center font-semibold tabular-nums"
            />
            <button
              type="button"
              aria-label="수량 증가"
              disabled={quantity >= limit}
              onClick={() => editQuantity(String(quantity + 1))}
              className="grid size-11 place-items-center disabled:opacity-30"
            >
              <Plus size={17} />
            </button>
          </div>
        </div>
      )}

      {limit > 0 && (
        <p
          id="quantity-limit"
          className="-mt-3 text-right text-xs text-muted-foreground"
        >
          {inCart > 0 && `이미 담은 수량 ${inCart}개 · `}최대 {limit}개 추가
          가능
        </p>
      )}

      <div className="flex items-center justify-between">
        <span className="font-semibold">총 상품 금액</span>
        <strong
          aria-live="polite"
          className="text-2xl font-bold text-secondary"
        >
          {won(total)}
        </strong>
      </div>

      <BudgetBar adding={adding} />

      <div className="flex items-stretch gap-3">
        <button
          type="button"
          aria-label={`상품 찜 ${likeCount}개`}
          aria-pressed={liked}
          disabled={pending}
          onClick={toggleLike}
          className="flex h-13 min-w-13 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-secondary px-3 font-bold tabular-nums text-secondary disabled:opacity-60"
        >
          <Heart fill={liked ? "currentColor" : "none"} aria-hidden="true" />
          {likeCount}
        </button>
        {limit > 0 ? (
          // 공통 버튼이 한 개를 담은 뒤 나머지 수량만 팀의 수량 변경 함수로 추가한다.
          <div
            className="flex-1 [&>button]:size-full [&>button]:cursor-pointer [&>button]:rounded-lg [&>button]:bg-secondary [&>button]:font-bold [&>button]:text-secondary-foreground [&>button:hover]:bg-secondary/90"
            onClick={(event) => {
              if (!(event.target instanceof HTMLButtonElement)) return;
              if (quantity > 1) changeQuantity(product.id, quantity - 1);
              setDraft("1");
            }}
          >
            <AddToCartButton product={product} />
          </div>
        ) : (
          <p className="grid flex-1 place-items-center rounded-lg bg-muted text-center font-semibold text-destructive">
            {soldOut ? "품절된 상품입니다." : "최대 수량을 담았어요."}
          </p>
        )}
      </div>
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
    </section>
  );
}
