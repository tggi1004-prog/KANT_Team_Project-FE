"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, PackageOpen, PencilLine, RotateCcw, Undo2 } from "lucide-react";
import { cn } from "cn";
import { formatPrice } from "@/lib/format";
import { unavailableReason } from "@/lib/package-total";
import type { PackageLine, PackageView } from "@/types/package";
import { useBox } from "./BoxContext";
import { Carton, type CartonState } from "./Carton";
import { DeleteBoxButton } from "./DeleteBoxButton";
import { LikeControl } from "./LikeControl";
import { withQty, type Viewer } from "./model";
import { BoxButton, CopyLinkButton, KindBadge, ProductThumb, QtyStepper, Receipt, ReasonTag, boxLinkClass } from "./ui";
import s from "./box.module.css";

function focusSoon(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

function useUnboxing() {
  const [state, setState] = useState<CartonState>("closed");
  const [round, setRound] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setState("open"), reduce ? 0 : 180);
    return () => clearTimeout(t);
  }, [round]);
  return {
    state,
    round,
    replay: () => {
      setState("closed");
      setRound((r) => r + 1);
    },
  };
}

function ItemCard({
  line,
  index,
  onQty,
  onSetAside,
}: {
  line: PackageLine;
  index: number;
  onQty: (q: number) => void;
  onSetAside: () => void;
}) {
  const { product, quantity } = line;
  const blocked = unavailableReason(product) !== null;
  return (
    <li
      className={cn("flex flex-col gap-3 rounded-[1.75rem] bg-card p-3 shadow-sm ring-1 ring-border", s.popOut)}
      style={{ ["--i" as string]: index }}
    >
      <ProductThumb
        product={product}
        className={cn("aspect-square w-full rounded-[1.25rem] bg-white ring-1 ring-border/60", blocked && "opacity-60 grayscale")}
        sizes="(min-width: 1024px) 220px, 45vw"
      />
      <div className="min-w-0 space-y-1 px-1">
        {product.brand && <p className="text-[11px] font-semibold text-muted-foreground">{product.brand}</p>}
        <p className="line-clamp-2 text-sm font-semibold leading-snug">{product.name}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatPrice(product.price)} × {quantity}
        </p>
        <p className={cn("font-extrabold tabular-nums", blocked && "text-muted-foreground line-through")}>
          {formatPrice(product.price * quantity)}
        </p>
        <ReasonTag product={product} />
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <QtyStepper label={product.name} value={quantity} onChange={onQty} disabled={blocked} />
        <button
          id={`take-out-${product.id}`}
          type="button"
          onClick={onSetAside}
          className="h-9 rounded-full px-3.5 text-xs font-bold text-secondary outline-none hover:bg-secondary/10 focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          옆에 빼 두기
        </button>
      </div>
    </li>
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
  const box = useUnboxing();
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
    <div className="space-y-8">
      <Link href={paths.list} className={boxLinkClass("ghost", "-ml-4 h-10 px-4")}>
        <ArrowLeft />
        상자 목록
      </Link>

      <div className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-14">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Carton state={box.state} className="mt-14">
            <div className={cn(s.label, "mt-5 space-y-4 p-5")}>
              <div className="flex flex-wrap items-center gap-2">
                <KindBadge official={pkg.isOfficial} />
                <span className="text-xs text-muted-foreground">보낸 사람 {pkg.authorNickname}</span>
              </div>
              <h1 className="font-title text-2xl leading-snug">{pkg.name}</h1>
              {pkg.description && <p className="text-sm leading-relaxed">{pkg.description}</p>}
              <div className="flex flex-wrap gap-2">
                <LikeControl pkg={pkg} viewer={viewer} />
                <CopyLinkButton path={paths.detail(pkg.id)} />
              </div>
              {(pkg.isMine || canDelete) && (
                <div className="flex flex-wrap gap-2 border-t border-dashed border-border pt-4">
                  {pkg.isMine && (
                    <Link href={paths.edit(pkg.id)} className={boxLinkClass("soft", "h-10 px-5")}>
                      <PencilLine />
                      상자 다시 싸기
                    </Link>
                  )}
                  {canDelete && <DeleteBoxButton id={pkg.id} name={pkg.name} />}
                </div>
              )}
            </div>
          </Carton>
          <BoxButton tone="ghost" onClick={box.replay} className="h-10 px-4 text-muted-foreground">
            <RotateCcw />
            상자 다시 열기
          </BoxButton>
          <Receipt lines={inBox} label="상자 안" className="max-lg:fixed max-lg:inset-x-4 max-lg:bottom-4 max-lg:z-30" />
        </div>

        <div className="min-w-0 space-y-8">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <PackageOpen className="size-5 text-[#a86f39]" />
              상자에서 꺼낸 물건
            </h2>
            <p className="text-sm text-muted-foreground">필요 없는 물건은 옆에 빼 두세요. 합계에서 빠지고 원래 상자는 그대로예요.</p>
          </div>

          {inBox.length === 0 ? (
            <p className="rounded-[2rem] border-2 border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
              상자가 비었어요. 아래에서 다시 넣을 수 있어요.
            </p>
          ) : (
            <ul key={box.round} className={cn("grid grid-cols-2 gap-4 sm:grid-cols-3", box.state !== "open" && "invisible")}>
              {inBox.map((line, i) => (
                <ItemCard
                  key={line.product.id}
                  line={line}
                  index={i}
                  onQty={(q) => setQty((prev) => withQty(prev, line.product.id, Math.max(1, q)))}
                  onSetAside={() => move(line.product.id, true)}
                />
              ))}
            </ul>
          )}

          {setAsideLines.length > 0 && (
            <section aria-labelledby="aside-title" className={cn(s.tray, "space-y-4 rounded-[2rem] bg-muted/50 p-5 ring-1 ring-border")}>
              <h2 id="aside-title" className="text-sm font-bold">
                옆에 빼 둔 물건 · 합계에서 빠져요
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
