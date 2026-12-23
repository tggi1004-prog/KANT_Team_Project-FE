"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Check, Heart, Link2, Minus, Plus } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import BhBadge from "@/components/ui/common/BhBadge";
import { formatPrice } from "@/lib/format";
import type { PackageLine, PackageProduct } from "@/types/package";
import { reasonLabel, summarize } from "./model";

type Tone = "primary" | "kraft" | "kraftOutline" | "soft" | "ghost" | "danger";

const TONES: Record<Tone, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/85 shadow-sm",
  kraft: "bg-[#b97f45] text-white hover:bg-[#a86f39] shadow-sm",
  kraftOutline: "bg-card text-[#8a5a2b] ring-1 ring-[#b97f45] hover:bg-[#b97f45]/10",
  soft: "bg-card text-foreground ring-1 ring-border hover:bg-muted",
  ghost: "bg-transparent hover:bg-muted",
  danger: "bg-transparent text-destructive ring-1 ring-destructive/30 hover:bg-destructive/10",
};

export function BoxButton({
  tone = "primary",
  className,
  ...props
}: ComponentProps<typeof Button> & { tone?: Tone }) {
  return (
    <Button
      variant="ghost"
      className={cn("h-11 gap-2 rounded-full px-6 text-sm font-bold", TONES[tone], className)}
      {...props}
    />
  );
}

export function boxLinkClass(tone: Tone = "primary", className?: string) {
  return cn(
    "inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 [&_svg]:size-4",
    TONES[tone],
    className,
  );
}

export function KindBadge({ official, className }: { official: boolean; className?: string }) {
  return (
    <BhBadge
      tone={official ? "primary" : "default"}
      className={cn("shrink-0 px-3 py-1 font-bold", !official && "bg-accent text-accent-foreground", className)}
    >
      {official ? "공식 추천" : "사용자 추천"}
    </BhBadge>
  );
}

export function ReasonTag({ product, className }: { product: PackageProduct; className?: string }) {
  const reason = reasonLabel(product);
  if (!reason) return null;
  return (
    <BhBadge tone="destructive" className={cn("shrink-0 px-2.5 py-1 font-bold", className)}>
      {reason} · 합계 제외
    </BhBadge>
  );
}

export function LikeButton({
  count,
  liked,
  onToggle,
  pending = false,
  compact = false,
}: {
  count: number;
  liked: boolean;
  onToggle: () => void;
  pending?: boolean;
  compact?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      onClick={onToggle}
      aria-busy={pending}
      aria-pressed={liked}
      aria-label={`좋아요 ${count}개${liked ? ", 내가 누름" : ""}`}
      className={cn(
        "shrink-0 rounded-full font-bold tabular-nums ring-1",
        compact ? "h-9 gap-1.5 px-3.5 text-xs" : "h-11 gap-2 px-5",
        liked
          ? "bg-secondary text-secondary-foreground ring-secondary hover:bg-secondary/90 hover:text-secondary-foreground"
          : "bg-card ring-border hover:ring-secondary",
      )}
    >
      <Heart className={compact ? "size-3.5" : "size-4"} fill={liked ? "currentColor" : "none"} />
      {count}
    </Button>
  );
}

export function QtyStepper({
  value,
  onChange,
  label,
  min = 1,
  max = 99,
  disabled = false,
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={`${label} 수량`} className="inline-flex shrink-0 items-center rounded-full bg-muted p-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full hover:bg-card"
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label={`${label} 하나 빼기`}
      >
        <Minus />
      </Button>
      <span className="w-8 text-center text-sm font-extrabold tabular-nums" aria-live="polite">
        {value}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full hover:bg-card"
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`${label} 하나 더하기`}
      >
        <Plus />
      </Button>
    </div>
  );
}

export function ProductThumb({
  product,
  className,
  sizes = "96px",
}: {
  product: PackageProduct;
  className?: string;
  sizes?: string;
}) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden bg-white", className)}>
      {product.image_url ? (
        <Image src={product.image_url} alt="" fill sizes={sizes} className="object-cover" draggable={false} />
      ) : null}
    </span>
  );
}

export function Receipt({
  lines,
  label,
  className,
  children,
}: {
  lines: PackageLine[];
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  const { total, itemCount } = summarize(lines);
  return (
    <div className={cn("space-y-3 rounded-[1.75rem] bg-foreground px-6 py-4 text-background shadow-lg", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1" aria-live="polite">
        <span className="text-sm">
          {label} <b className="tabular-nums">{itemCount}개</b>
        </span>
        <span className="text-xl font-extrabold tabular-nums">합계 {formatPrice(total)}</span>
      </div>
      {children}
    </div>
  );
}

export function Byline({
  official,
  author,
  spaced,
  truncate = false,
}: {
  official: boolean;
  author: string;
  spaced: boolean;
  truncate?: boolean;
}) {
  const name = `by ${official ? "방한칸" : author}`;
  return (
    <span
      className={cn("inline-flex items-center gap-1 align-top font-bold whitespace-nowrap text-foreground", spaced && "ml-1", truncate && "max-w-full")}
    >
      {truncate ? <span className="truncate">{name}</span> : name}
      {official && (
        <span role="img" aria-label="방한칸 공식" className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-white">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
      )}
    </span>
  );
}

export function ProductTile({
  product,
  href,
  sizes,
  price,
  detail,
  actions,
  className,
  ...props
}: Omit<ComponentProps<"li">, "children"> & {
  product: PackageProduct;
  href?: string;
  sizes: string;
  price: ReactNode;
  detail?: ReactNode;
  actions: ReactNode;
}) {
  const blocked = reasonLabel(product) !== null;
  const head = (
    <>
      <ProductThumb
        product={product}
        className={cn("aspect-square w-full rounded-[1.25rem] ring-1 ring-border/60", blocked && "opacity-60 grayscale")}
        sizes={sizes}
      />
      <span className="mt-3 block space-y-1 px-1">
        {product.brand && <span className="block text-[11px] font-semibold text-muted-foreground">{product.brand}</span>}
        <span className={cn("line-clamp-2 text-sm font-semibold leading-snug", href && "group-hover/tile:underline")}>
          {product.name}
        </span>
      </span>
    </>
  );
  return (
    <li className={cn("flex flex-col gap-3 rounded-[1.75rem] bg-card p-3 shadow-sm ring-1 ring-border", className)} {...props}>
      {href ? (
        <Link
          href={href}
          className="group/tile -m-1 block rounded-[1.5rem] p-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {head}
        </Link>
      ) : (
        <div>{head}</div>
      )}
      <div className="-mt-2 min-w-0 flex-1 space-y-1 px-1">
        {detail}
        {price}
        <ReasonTag product={product} />
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">{actions}</div>
    </li>
  );
}

export const mutedActionClass =
  "h-9 rounded-full px-3.5 text-xs font-bold text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40";

export function CopyLinkButton({ path, className }: { path: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <BoxButton
      tone="soft"
      className={className}
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        try {
          await navigator.clipboard.writeText(url);
        } catch {
          window.prompt("아래 링크를 복사해 주세요", url);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? <Check /> : <Link2 />}
      <span aria-live="polite">{copied ? "복사했어요" : "링크 복사"}</span>
    </BoxButton>
  );
}

