"use client";

import { Heart, ShoppingCart } from "lucide-react";
import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";
import type { ProductCard } from "@/types/product";
import { saveProductLike } from "../[id]/actions";

const button =
  "relative flex min-h-11 flex-1 items-center justify-center gap-1.5 cursor-pointer rounded-xl text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45";

export default function CardActions({
  product,
  liked,
}: {
  product: ProductCard;
  liked?: boolean;
}) {
  const { addProducts, carts, isLoaded, toast } = useCart();
  const [pending, startTransition] = useTransition();
  const quantity = carts.find((i) => i.id === product.id)?.quantity ?? 0;
  const action =
    product.stock < 1
      ? "품절"
      : quantity >= Math.min(product.stock, 99)
        ? "최대 수량을 담았어요"
        : quantity
          ? "하나 더 담기"
          : "장바구니 담기";
  const cartLabel = quantity
    ? `장바구니에 ${quantity}개 담김 · ${action}`
    : action;
  const likeLabel =
    liked === undefined
      ? "찜 상태를 불러오지 못했어요"
      : liked
        ? "찜 해제"
        : "찜하기";
  function like() {
    startTransition(async () => {
      try {
        const error = await saveProductLike(product.id, !liked);
        if (error) toast(error);
        else window.dispatchEvent(new Event("likes-changed"));
      } catch (error) {
        unstable_rethrow(error);
        toast("찜을 저장하지 못했어요. 다시 시도해 주세요.");
      }
    });
  }
  return (
    <div className="relative mt-auto flex shrink-0 gap-1 border-t border-border/65 p-1">
      <button
        type="button"
        title={cartLabel}
        aria-label={product.name + " " + cartLabel}
        disabled={!isLoaded || quantity >= Math.min(product.stock, 99)}
        className={
          button +
          (quantity
            ? " border-primary bg-primary text-primary-foreground hover:bg-primary/90"
            : "  text-primary hover:bg-primary/15")
        }
        onClick={() => {
          const error = addProducts([{ product, quantity: 1 }]);
          if (error) toast(error);
        }}
      >
        <ShoppingCart size={19} aria-hidden />
        <span>
          {quantity ? quantity + "개" : product.stock ? "담기" : "품절"}
        </span>
      </button>
      <button
        type="button"
        title={likeLabel}
        aria-label={
          product.name +
          " " +
          likeLabel +
          " " +
          (product.like_count ?? 0) +
          "개"
        }
        aria-pressed={liked}
        aria-busy={pending}
        disabled={pending || liked === undefined}
        onClick={like}
        className={
          button +
          " bg-card text-secondary hover:bg-secondary/5 aria-pressed:border-secondary/30 aria-pressed:bg-secondary/10"
        }
      >
        <Heart size={19} fill={liked ? "currentColor" : "none"} aria-hidden />
        {product.like_count ?? 0}
      </button>
    </div>
  );
}
