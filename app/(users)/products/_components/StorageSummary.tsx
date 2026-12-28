import BhButton, { buttonVariants } from "@/components/ui/common/BhButton";
import { useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/format";
import type { ProductCard } from "@/types/product";
import Link from "next/link";
import { productsById } from "./storage-data";

export default function StorageSummary({
  lines,
  stacked,
}: {
  stacked?: boolean;
  lines: { product: ProductCard; quantity: number }[];
}) {
  const { addProducts, carts } = useCart();
  const [error, fail] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  const total = lines.reduce((n, l) => n + l.quantity, 0);
  const price = lines.reduce((n, l) => n + l.product.price * l.quantity, 0);
  const quantities = lines.map(
    (l) => carts.find((c) => c.id === l.product.id)?.quantity ?? 0,
  );
  const missing = lines.reduce(
    (sum, l, i) => sum + Math.max(0, l.quantity - quantities[i]),
    0,
  );
  const done = missing === 0;
  async function submit() {
    if (submitting.current || done || !total) return;
    submitting.current = true;
    setPending(true);
    fail("");
    try {
      const fresh = await productsById(lines.map((l) => l.product.id));
      const additions = lines.map(({ product: p, quantity }) => {
        const product = fresh.find((o) => o.id === p.id);
        if (
          !product ||
          product.price !== p.price ||
          product.width_cm !== p.width_cm ||
          product.depth_cm !== p.depth_cm ||
          product.height_cm !== p.height_cm
        )
          throw Error();
        return { product, quantity };
      });
      const message = addProducts(additions, "ensure");
      if (message) fail(message);
    } catch {
      fail(
        "상품 정보가 바뀌었거나 조회에 실패했어요. 새로고침 후 다시 확인해 주세요.",
      );
    } finally {
      setPending(false);
      submitting.current = false;
    }
  }
  if (!total) return null;
  return (
    <div className="sticky bottom-0 z-10 border-t bg-card py-2 sm:static sm:pt-4 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {stacked && (
        <p className="mb-1 text-xs text-muted-foreground">
          쌓아도 되는지, 허용 무게는 얼마인지 확인하세요.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <details className="group min-w-0">
          <summary className="inline-flex min-h-12 flex-wrap cursor-pointer items-center gap-x-2 text-sm font-medium text-primary">
            <span className="sr-only">상품 {lines.length}종 내역</span>
            <span>{total.toLocaleString("ko-KR")}개</span>
            <strong className="text-base sm:text-xl">
              {formatPrice(price)}
            </strong>
            <ChevronUp size={16} className="group-open:rotate-180" />
          </summary>
          <div className="absolute inset-x-0 bottom-full z-10 grid max-h-48 gap-3 overflow-y-auto rounded-t-2xl border border-b-0 bg-card p-4 text-sm sm:static sm:min-w-80 sm:border-none sm:px-0">
            {lines.map(({ product, quantity }) => (
              <div key={product.id} className="flex min-w-0 gap-2">
                <span className="truncate">{product.name}</span>
                <span className="ml-auto shrink-0">
                  {quantity}개 · {formatPrice(product.price * quantity)}
                </span>
              </div>
            ))}
            {missing < total && (
              <span className="text-muted-foreground">
                장바구니에 {total - missing}개 있음
              </span>
            )}
          </div>
        </details>
        {done ? (
          <Link
            href="/cart"
            className={buttonVariants({
              className: "rounded-full! min-h-12",
            })}
          >
            장바구니 보기
          </Link>
        ) : (
          <BhButton
            disabled={pending}
            onClick={submit}
            className="min-h-12 cursor-pointer rounded-full! sm:px-7!"
          >
            {pending
              ? "상품 확인 중…"
              : missing === total
                ? total.toLocaleString("ko-KR") + "개 담기"
                : missing + "개 더 담기"}
          </BhButton>
        )}
      </div>
      {error && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
