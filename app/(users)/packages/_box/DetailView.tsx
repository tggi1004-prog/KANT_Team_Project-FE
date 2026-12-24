"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, Check, PackageOpen, PencilLine, ShoppingCart, Undo2 } from "lucide-react";
import { cn } from "cn";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/format";
import { unavailableReason } from "@/lib/package-total";
import type { PackageLine, PackageProduct, PackageView } from "@/types/package";
import type { ProductCard } from "@/types/product";
import { useBox } from "./BoxContext";
import { Carton, type CartonState } from "./Carton";
import { DeleteBoxButton } from "./DeleteBoxButton";
import { LikeControl } from "./LikeControl";
import { withQty, type Viewer } from "./model";
import { BoxButton, Byline, CopyLinkButton, ProductThumb, ProductTile, QtyStepper, Receipt, boxLinkClass, mutedActionClass } from "./ui";
import s from "./box.module.css";

function focusSoon(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function useUnboxing() {
  const [state, setState] = useState<CartonState>("closed");
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setState("open"), reduce ? 0 : 180);
    return () => clearTimeout(t);
  }, []);
  return state;
}

function toCartProduct(p: PackageProduct): ProductCard {
  return {
    id: p.id,
    store: p.store,
    brand: p.brand,
    name: p.name,
    category: p.category,
    price: p.price,
    stock: p.stock,
    image_url: p.image_url,
    width_cm: p.width_cm ?? null,
    depth_cm: p.depth_cm ?? null,
    height_cm: p.height_cm ?? null,
    rating: p.rating ?? null,
    review_count: p.review_count ?? null,
    tags: p.tags ?? [],
  };
}

function AddToCart({ lines }: { lines: PackageLine[] }) {
  const { addToCart } = useCart();
  
  const [added, setAdded] = useState(false);
  useLayoutEffect(() => () => setAdded(false), []);

  const ready = lines.filter(
    (l) => l.quantity > 0 && !unavailableReason(l.product),
  );
  const count = ready.reduce((sum, l) => sum + l.quantity, 0);
  const pill = "h-12 w-full rounded-full text-sm font-bold";

  if (added) {
    return (
      <Link
        href="/cart"
        className={boxLinkClass(
          "soft",
          cn(pill, "bg-background text-foreground"),
        )}
      >
        <Check />
        담았어요 · 장바구니 보기
      </Link>
    );
  }
  return (
    <BoxButton
      tone="kraft"
      className={pill}
      disabled={count === 0}
      onClick={() => {
        for (const { product, quantity } of ready) {
          const item = toCartProduct(product);
          for (let i = 0; i < quantity; i++) addToCart(item);
        }
        setAdded(true);
      }}
    >
      <ShoppingCart />
      {count}개 장바구니에 담기
    </BoxButton>
  );
}

export function MissingBox({ deleted = false }: { deleted?: boolean }) {
  const { paths } = useBox();
  return (
    <div className="mx-auto max-w-md space-y-6 py-10 text-center">
      <Carton state="open" className="mx-auto max-w-xs">
        <div className={cn(s.hole, "h-24 rounded-[1.25rem]")} />
      </Carton>
      <div className="space-y-2">
        <h1 className="font-title text-2xl">{deleted ? "이미 버려진 상자예요" : "이용할 수 없는 상자예요"}</h1>
        <p className="text-sm text-muted-foreground">
          {deleted ? "작성자나 관리자가 이 패키지를 삭제했어요." : "삭제되었거나 비공개이거나 주소가 잘못되었어요."}
        </p>
      </div>
      <Link href={paths.list} className={boxLinkClass("primary")}>
        목록으로 돌아가기
      </Link>
    </div>
  );
}

export function DetailView({ pkg, viewer }: { pkg: PackageView; viewer: Viewer }) {
  const { paths } = useBox();
  const boxState = useUnboxing();
  const [qty, setQty] = useState(() => Object.fromEntries(pkg.lines.map((l) => [l.product.id, l.quantity])));
  const [aside, setAside] = useState<Set<number>>(() => new Set());

  const lines = pkg.lines.map((l) => ({ product: l.product, quantity: qty[l.product.id] ?? l.quantity }));
  const inBox = lines.filter((l) => !aside.has(l.product.id));
  const setAsideLines = lines.filter((l) => aside.has(l.product.id));

  const move = (id: number, out: boolean) => {
    setAside((prev) => {
      const next = new Set(prev);
      if (out) next.add(id);
      else next.delete(id);
      return next;
    });
    focusSoon(out ? `put-back-${id}` : `take-out-${id}`);
  };

  const canDelete = viewer && (pkg.isMine || viewer.isAdmin);

  return (
    <div className="space-y-8 max-lg:pb-44">
      <Link href={paths.list} className={boxLinkClass("ghost", "-ml-4 h-10 px-4")}>
        <ArrowLeft />
        패키지 목록
      </Link>

      <div className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-14">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Carton state={boxState} className="mt-14" ribbon>
            <div className={cn(s.label, "mt-5 space-y-4 p-5")}>
              <h1 className="font-title text-2xl leading-snug">{pkg.name}</h1>
              <p className="text-sm leading-relaxed">
                {pkg.description}
                <Byline official={pkg.isOfficial} author={pkg.authorNickname} spaced={pkg.description !== ""} />
              </p>
              <div className="flex flex-wrap gap-2">
                <LikeControl pkg={pkg} viewer={viewer} />
                <CopyLinkButton path={paths.detail(pkg.id)} />
              </div>
              {(pkg.isMine || canDelete) && (
                <div className="flex flex-wrap gap-2 border-t border-dashed border-border pt-4">
                  {pkg.isMine && (
                    <Link href={paths.edit(pkg.id)} className={boxLinkClass("soft", "h-10 px-5")}>
                      <PencilLine />
                      수정하기
                    </Link>
                  )}
                  {canDelete && <DeleteBoxButton id={pkg.id} name={pkg.name} />}
                </div>
              )}
            </div>
          </Carton>
          <Receipt lines={inBox} label="담긴 물건" className="max-lg:fixed max-lg:inset-x-4 max-lg:bottom-4 max-lg:z-30">
            <AddToCart lines={inBox} />
          </Receipt>
        </div>

        <div className="min-w-0 space-y-8">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <PackageOpen className="size-5 text-[#a86f39]" />
              패키지 구성
            </h2>
            <p className="text-sm text-muted-foreground">상자에 담긴 물건들 중 필요 없는 건 빼고 장바구니에 담을 수 있어요.</p>
          </div>

          {inBox.length === 0 ? (
            <p className="rounded-[2rem] border-2 border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
              상자가 비었어요. 아래에서 다시 넣을 수 있어요.
            </p>
          ) : (
            <ul className={cn("grid grid-cols-2 gap-4 sm:grid-cols-3", boxState !== "open" && "invisible")}>
              {inBox.map(({ product, quantity }, i) => {
                const blocked = unavailableReason(product) !== null;
                return (
                  <ProductTile
                    key={product.id}
                    product={product}
                    href={`/products/${product.id}`}
                    sizes="(min-width: 1024px) 220px, 45vw"
                    className={s.popOut}
                    style={{ ["--i" as string]: i }}
                    detail={
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatPrice(product.price)} × {quantity}
                      </p>
                    }
                    price={
                      <p className={cn("font-extrabold tabular-nums", blocked && "text-muted-foreground line-through")}>
                        {formatPrice(product.price * quantity)}
                      </p>
                    }
                    actions={
                      <>
                        <QtyStepper
                          label={product.name}
                          value={quantity}
                          onChange={(q) => setQty((prev) => withQty(prev, product.id, Math.max(1, q)))}
                          disabled={blocked}
                        />
                        <button
                          id={`take-out-${product.id}`}
                          type="button"
                          onClick={() => move(product.id, true)}
                          aria-label={`${product.name} 빼기`}
                          className={mutedActionClass}
                        >
                          빼기
                        </button>
                      </>
                    }
                  />
                );
              })}
            </ul>
          )}

          {setAsideLines.length > 0 && (
            <section aria-labelledby="aside-title" className={cn(s.tray, "space-y-4 rounded-[2rem] bg-muted/50 p-5 ring-1 ring-border")}>
              <h2 id="aside-title" className="text-sm font-bold">
                뺀 물건
              </h2>
              <ul className="space-y-2">
                {setAsideLines.map(({ product, quantity }) => (
                  <li key={product.id} className={cn("flex items-center gap-3 rounded-[1.25rem] bg-card p-2 pr-3 ring-1 ring-border", s.settle)}>
                    <ProductThumb product={product} className="size-12 rounded-xl opacity-60" sizes="48px" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-muted-foreground">{product.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatPrice(product.price)} × {quantity}
                      </p>
                    </div>
                    <BoxButton
                      id={`put-back-${product.id}`}
                      tone="soft"
                      className="h-9 px-4 text-xs"
                      onClick={() => move(product.id, false)}
                    >
                      <Undo2 />
                      다시 넣기
                    </BoxButton>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
