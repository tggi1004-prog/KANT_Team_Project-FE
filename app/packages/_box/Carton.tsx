import type { ReactNode } from "react";
import { cn } from "cn";
import { formatPrice } from "@/lib/format";
import type { PackageView } from "@/types/package";
import { summarize } from "./model";
import { KindBadge, ProductThumb } from "./ui";
import s from "./box.module.css";

export type CartonState = "closed" | "opening" | "open" | "sealing" | "sealed";

export function Carton({
  state,
  children,
  className,
  bodyClassName,
}: {
  state: CartonState;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div data-state={state} className={cn(s.carton, className)}>
      <div className={s.lid} aria-hidden>
        <span className={cn(s.flap, s.flapLeft)} />
        <span className={cn(s.flap, s.flapRight)} />
      </div>
      <div className={cn(s.body, "p-4 sm:p-5", bodyClassName)}>
        <div className="relative">{children}</div>
      </div>
      <span className={cn(s.tape, s.tapeLid)} aria-hidden />
      <span className={cn(s.tape, s.tapeBody)} aria-hidden />
    </div>
  );
}

export function ShippingLabel({ pkg }: { pkg: PackageView }) {
  const { total, kindCount, itemCount } = summarize(pkg.lines);
  return (
    <div className={cn(s.label, "mt-5 space-y-3 p-4 text-left")}>
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-2.5">
        <span className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground">송장</span>
        <KindBadge official={pkg.isOfficial} />
      </div>
      <h3 className="line-clamp-1 font-title text-lg leading-snug">{pkg.name}</h3>
      <div className="flex gap-1.5" aria-hidden>
        {pkg.lines.slice(0, 5).map(({ product }) => (
          <ProductThumb key={product.id} product={product} className="size-10 rounded-xl ring-1 ring-border" sizes="40px" />
        ))}
        {pkg.lines.length > 5 && (
          <span className="grid size-10 place-items-center rounded-xl bg-muted text-xs font-bold text-muted-foreground">
            +{pkg.lines.length - 5}
          </span>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">보낸 사람</dt>
        <dd className="truncate font-semibold">{pkg.authorNickname}</dd>
        <dt className="text-muted-foreground">내용물</dt>
        <dd className="font-semibold tabular-nums">
          {kindCount}종 · {itemCount}개
        </dd>
      </dl>
      <p className="text-right text-xl font-extrabold tabular-nums">{formatPrice(total)}</p>
    </div>
  );
}
