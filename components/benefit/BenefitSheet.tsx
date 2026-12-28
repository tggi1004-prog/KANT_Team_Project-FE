"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Drawer } from "@base-ui/react/drawer";
import { Check, ChevronUp, Lock, X } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { BENEFITS, getBenefitStatus } from "@/lib/budget";
import { formatPrice } from "@/lib/format";
import type { CartItem } from "@/types/cart";
import styles from "./BenefitSheet.module.css";

// 마지막으로 축하 화면을 보여 준 단계. 새로고침할 때마다 다시 축하하지 않게 저장합니다.
const SEEN_STORAGE_KEY = "benefitLevel";
const CELEBRATE_MS = 1500;
const THUMB_COUNT = 3;

const goalText = (goal: number) => `${goal / 10000}만 원`;

/** 메인과 상품 상세 화면 아래에 붙는 혜택 줄자. 누르면 혜택 목록과 담은 상품이 열립니다. */
export default function BenefitSheet() {
  const { carts, selectedTotal: total } = useCart();
  const status = getBenefitStatus(total);
  const celebrating = useCelebration(status.level);
  // 최근에 담은 상품이 앞에 오게 합니다.
  const items = carts.filter((item) => item.selected).reverse();

  const gauge = { ...status, total, celebrating };
  const headline = getHeadline(gauge);

  return (
    <Drawer.Root>
      {/* sticky라서 페이지 맨 아래 내용을 가리지 않습니다. */}
      <div className="sticky bottom-0 z-40 border-t border-border bg-popover pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-4px_16px_rgb(43_42_28/8%)]">
        <Drawer.Trigger className="mx-auto block w-full max-w-6xl cursor-pointer px-4 py-3 text-left">
          <span className="flex min-h-9 items-center justify-between gap-3">
            <strong className="text-sm break-keep sm:text-base">{headline}</strong>
            <span className="flex shrink-0 items-center gap-2">
              <Thumbs items={items} />
              <ChevronUp size={20} aria-hidden="true" />
            </span>
          </span>
          <Ruler {...gauge} className="mt-1.5 h-4" />
          <GaugeCaption {...gauge} />
          <span className="sr-only">혜택 자세히 보기</span>
        </Drawer.Trigger>
      </div>
      <p aria-live="polite" className="sr-only">
        {celebrating ? headline : ""}
      </p>

      <Drawer.Portal>
        <Drawer.Backdrop className={styles.backdrop} />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup
            className={`${styles.popup} rounded-t-3xl bg-popover px-5 pt-3 text-popover-foreground shadow-xl outline-none sm:px-8`}
          >
            <div className="mx-auto h-1 w-12 rounded-full bg-input" />
            <Drawer.Content className="relative mx-auto w-full max-w-4xl pt-6">
              <Drawer.Title className="pr-10 font-title text-2xl leading-snug break-keep sm:text-3xl sm:leading-snug">
                {headline}
              </Drawer.Title>
              <Drawer.Description className="mt-2 text-sm break-keep text-muted-foreground">
                달성한 혜택 중 가장 큰 할인 하나를 받을 수 있어요.
              </Drawer.Description>

              <Ruler {...gauge} className="mt-5 h-12" />
              <GaugeCaption {...gauge} />
              <BenefitList level={status.level} />
              <PickedItems items={items} />

              <Drawer.Close
                aria-label="닫기"
                className="absolute -right-2 top-3 grid size-11 cursor-pointer place-items-center rounded-full hover:bg-muted"
              >
                <X size={20} aria-hidden="true" />
              </Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

// 새 단계에 오르면 잠깐 true가 됩니다. 이때 줄자를 가득 채워 보여 준 뒤 비웁니다.
function useCelebration(level: number) {
  const [seen, setSeen] = useState<number | null>(null);

  useEffect(() => {
    if (seen === level) return;
    const timer = setTimeout(
      () => {
        if (seen === null) {
          setSeen(Number(localStorage.getItem(SEEN_STORAGE_KEY)) || 0);
          return;
        }
        // 상품을 빼서 단계가 내려가도 저장해, 다시 달성하면 또 축하합니다.
        localStorage.setItem(SEEN_STORAGE_KEY, String(level));
        setSeen(level);
      },
      seen !== null && level > seen ? CELEBRATE_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [seen, level]);

  return seen !== null && level > seen;
}

type Gauge = ReturnType<typeof getBenefitStatus> & {
  total: number;
  celebrating: boolean;
};

function getHeadline({ total, reached, next, celebrating }: Gauge) {
  if (celebrating && reached)
    return `${formatPrice(reached.discount)} 할인 혜택이 열렸어요!`;
  if (!next) return "모든 혜택을 열었어요!";
  if (total === 0) return `${goalText(next.goal)} 담으면 첫 혜택이 열려요`;

  const left = formatPrice(next.goal - total);
  return reached
    ? `${left} 더 담으면 ${formatPrice(next.discount)} 할인`
    : `${left} 더 담으면 첫 혜택이 열려요`;
}

// 진행 상황은 옆에 글자로도 나오므로 화면 읽기 프로그램에서는 건너뜁니다.
function Ruler({
  percent,
  celebrating,
  className,
}: Gauge & { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block overflow-hidden rounded-sm ring-1 ring-input ${styles.track} ${className}`}
    >
      <span
        className={`block h-full ${styles.tape}`}
        style={{ width: `${celebrating ? 100 : percent}%` }}
      />
    </span>
  );
}

function GaugeCaption({ total, reached, next }: Gauge) {
  return (
    <span className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 text-sm">
      {reached ? (
        <span className="flex items-center gap-1 font-bold text-primary">
          <Check size={16} aria-hidden="true" />
          {formatPrice(reached.discount)} 할인 혜택 달성
        </span>
      ) : (
        <span className="text-muted-foreground">
          {next && `첫 혜택 ${formatPrice(next.discount)} 할인`}
        </span>
      )}
      <span className="text-muted-foreground">
        <span className="font-bold text-foreground">{formatPrice(total)}</span>
        {next && ` / ${goalText(next.goal)}`}
      </span>
    </span>
  );
}

function BenefitList({ level }: { level: number }) {
  return (
    <ul className="mt-5 border-t border-border">
      {BENEFITS.map(({ goal, discount }, index) => {
        const done = index < level;
        const Icon = done ? Check : Lock;
        return (
          <li
            key={goal}
            className={`flex items-center justify-between gap-3 border-b border-border py-3 ${
              done ? "font-bold text-primary" : "text-muted-foreground"
            }`}
          >
            <span className="flex items-center gap-2">
              <Icon size={18} aria-hidden="true" />
              {goalText(goal)} 담으면
              {done && <span className="sr-only">(달성)</span>}
            </span>
            <span>{formatPrice(discount)} 할인</span>
          </li>
        );
      })}
    </ul>
  );
}

function PickedItems({ items }: { items: CartItem[] }) {
  const linkStyle =
    "mt-5 flex h-12 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground hover:bg-primary/90";

  // 화면을 옮길 때 시트도 닫히도록 Drawer.Close로 감쌉니다.
  if (items.length === 0) {
    return (
      <Drawer.Close
        nativeButton={false}
        render={<Link href="/products" />}
        className={linkStyle}
      >
        꿀템 담으러 가기
      </Drawer.Close>
    );
  }

  return (
    <>
      <h3 className="mt-5 font-bold">담은 꿀템 {items.length}종</h3>
      <ul
        data-base-ui-swipe-ignore="x"
        className="mt-3 flex gap-3 overflow-x-auto pb-1"
      >
        {items.map((item) => (
          <li key={item.id} className="w-20 shrink-0">
            <Thumb item={item} className="size-20 rounded-lg" />
            <p className="mt-1 truncate text-xs">{item.name}</p>
            <p className="text-xs text-muted-foreground">{item.quantity}개</p>
          </li>
        ))}
      </ul>
      <Drawer.Close
        nativeButton={false}
        render={<Link href="/cart" />}
        className={linkStyle}
      >
        장바구니 보기
      </Drawer.Close>
    </>
  );
}

function Thumbs({ items }: { items: CartItem[] }) {
  if (items.length === 0) return null;
  const rest = items.length - THUMB_COUNT;

  return (
    <span className="flex items-center">
      <span className="sr-only">담은 꿀템 {items.length}종</span>
      <span className="flex -space-x-2">
        {items.slice(0, THUMB_COUNT).map((item) => (
          <Thumb
            key={item.id}
            item={item}
            className="size-7 rounded-full border-2 border-popover sm:size-9"
          />
        ))}
      </span>
      {rest > 0 && (
        <span
          aria-hidden="true"
          className="ml-1 hidden text-sm text-muted-foreground sm:inline"
        >
          +{rest}
        </span>
      )}
    </span>
  );
}

// 상품명은 옆에 글자로 나오므로 사진의 alt는 비워 둡니다.
function Thumb({ item, className }: { item: CartItem; className: string }) {
  return (
    <span className={`relative block overflow-hidden bg-muted ${className}`}>
      {item.image_url && (
        <Image
          src={item.image_url}
          alt=""
          fill
          sizes="80px"
          className="object-cover"
        />
      )}
    </span>
  );
}
