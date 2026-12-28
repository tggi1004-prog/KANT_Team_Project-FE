"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Heart, PackagePlus } from "lucide-react";
import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import BhBadge from "@/components/ui/common/BhBadge";
import { formatPrice } from "@/lib/format";
import { unavailableReason, UNAVAILABLE_LABELS } from "@/lib/package-total";
import type { PackageLine, PackageSort, PackageView } from "@/types/package";
import { useBox } from "./BoxContext";
import { Carton } from "./Carton";
import { LikeControl } from "./LikeControl";
import { summarize, type Viewer } from "./model";
import { Byline, ProductThumb, boxLinkClass } from "./ui";
import s from "./box.module.css";

const OPEN_DELAY = 520;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BoxCard({ pkg, viewer = null, compact = false }: { pkg: PackageView; viewer?: Viewer; compact?: boolean }) {
  const router = useRouter();
  const { paths } = useBox();
  const [opening, setOpening] = useState(false);
  const pushTimer = useRef<number | undefined>(undefined);
  const href = paths.detail(pkg.id);

  useLayoutEffect(
    () => () => {
      window.clearTimeout(pushTimer.current);
      setOpening(false);
    },
    [],
  );

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      window.clearTimeout(pushTimer.current);
      setOpening(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || prefersReducedMotion()) return;
    e.preventDefault();
    if (opening) return;
    setOpening(true);
    router.prefetch(href);
    pushTimer.current = window.setTimeout(() => router.push(href), OPEN_DELAY);
  };

  const { total } = summarize(pkg.lines);

  return (
    <li className={cn("relative", compact && "flex flex-col", !opening && s.lift)}>
      <Link
        href={href}
        onClick={open}
        aria-label={`${pkg.name} 상자 열기`}
        className="absolute inset-0 rounded-[2rem] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      />
      <Carton
        state={opening ? "opening" : "closed"}
        className={cn("pointer-events-none mt-[calc(10.5%-1.25rem)]", compact && "flex flex-1 flex-col")}
        bodyClassName={compact ? "flex flex-1 flex-col [&>div]:flex [&>div]:flex-1 [&>div]:flex-col" : undefined}
        ribbon
      >
        {compact ? (
          <div className={cn(s.label, "mt-3 flex flex-1 flex-col p-3 text-left")}>
            <h3 className="line-clamp-2 font-title text-sm leading-snug sm:text-base">{pkg.name}</h3>
            <p className="mt-1 flex min-w-0 text-xs">
              <Byline official={pkg.isOfficial} author={pkg.authorNickname} spaced={false} truncate />
            </p>
            <UnavailableBadges lines={pkg.lines} />
            <div className="mt-auto flex gap-1 pt-3" aria-hidden>
              {pkg.lines.slice(0, 4).map(({ product }, i) => (
                <ProductThumb
                  key={product.id}
                  product={product}
                  className={cn("size-8 rounded-full ring-1 ring-border lg:size-9", i === 3 && "max-lg:hidden")}
                  sizes="36px"
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground tabular-nums">
                <Heart className="size-3.5" aria-hidden />
                <span className="sr-only">찜</span>
                {pkg.likeCount}
              </span>
              <p className="text-base font-extrabold tabular-nums">{formatPrice(total)}</p>
            </div>
          </div>
        ) : (
          <div className={cn(s.label, "mt-5 space-y-3 p-4 text-left")}>
            <h3 className="line-clamp-1 font-title text-lg leading-snug">{pkg.name}</h3>
            <Blurb text={pkg.description} official={pkg.isOfficial} author={pkg.authorNickname} />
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
            <div className="flex items-center justify-between gap-3">
              <div className="pointer-events-auto">
                <LikeControl pkg={pkg} viewer={viewer} compact />
              </div>
              <p className="text-xl font-extrabold tabular-nums">{formatPrice(total)}</p>
            </div>
          </div>
        )}
      </Carton>
      <span className="sr-only" aria-live="polite">
        {opening ? "테이프를 뜯는 중…" : ""}
      </span>
    </li>
  );
}

/** 금액에서 빠진 상품이 몇 종류인지 이유별로 알려 준다. 없으면 아무것도 그리지 않는다. */
function UnavailableBadges({ lines }: { lines: PackageLine[] }) {
  const badges = (["sold_out", "discontinued"] as const)
    .map((reason) => ({
      reason,
      count: lines.filter(({ product }) => unavailableReason(product) === reason).length,
    }))
    .filter(({ count }) => count > 0);
  if (badges.length === 0) return null;
  return (
    <p className="mt-2 flex flex-wrap gap-1">
      {badges.map(({ reason, count }) => (
        <BhBadge key={reason} tone="destructive">
          {`${count}개 ${UNAVAILABLE_LABELS[reason]}`}
        </BhBadge>
      ))}
    </p>
  );
}

function Blurb({ text, official, author }: { text: string; official: boolean; author: string }) {
  const boxRef = useRef<HTMLParagraphElement>(null);
  const probeRef = useRef<HTMLParagraphElement>(null);
  const probeTextRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(text);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const probe = probeRef.current;
    const probeText = probeTextRef.current;
    if (!box || !probe || !probeText) return;
    const chars = Array.from(text);
    const fit = () => {
      const limit = parseFloat(getComputedStyle(box).maxHeight) + 1;
      const fits = (n: number) => {
        probeText.textContent = n === chars.length ? text : `${chars.slice(0, n).join("").trimEnd()}…`;
        return probe.offsetHeight <= limit;
      };
      if (fits(chars.length)) return setShown(text);
      let lo = 0;
      let hi = chars.length - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(mid)) lo = mid;
        else hi = mid - 1;
      }
      setShown(lo === 0 ? "" : `${chars.slice(0, lo).join("").trimEnd()}…`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [text]);

  return (
    <div className="relative">
      <p ref={boxRef} className="max-h-10 overflow-hidden text-sm leading-5 text-muted-foreground sm:h-10">
        {shown}
        <Byline official={official} author={author} spaced={shown !== ""} />
      </p>
      <p
        ref={probeRef}
        aria-hidden
        className="invisible absolute inset-x-0 top-0 text-sm leading-5"
      >
        <span ref={probeTextRef} />
        <Byline official={official} author={author} spaced />
      </p>
    </div>
  );
}

function EmptyShelf({ text, cta }: { text: string; cta?: boolean }) {
  const { paths } = useBox();
  return (
    <div className="flex flex-col items-center gap-6 rounded-[2.5rem] border-2 border-dashed border-border px-6 py-12 text-center sm:flex-row sm:px-12 sm:text-left">
      <Carton state="open" className="w-40 shrink-0" bodyClassName="p-3 sm:p-3">
        <div className={cn(s.hole, "mt-3 h-16 rounded-[1rem]")} />
      </Carton>
      <div className="space-y-4">
        <p className="text-base font-semibold">{text}</p>
        {cta && (
          <Link href={paths.create} className={boxLinkClass("kraft")}>
            <PackagePlus />첫 패키지 만들기
          </Link>
        )}
      </div>
    </div>
  );
}

function Shelf({ packages, viewer, empty, cta }: { packages: PackageView[]; viewer: Viewer; empty: string; cta?: boolean }) {
  if (packages.length === 0) return <EmptyShelf text={empty} cta={cta} />;
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {packages.map((p) => (
        <BoxCard key={p.id} pkg={p} viewer={viewer} />
      ))}
    </ul>
  );
}

function SortToggle({ value }: { value: PackageSort }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <ToggleGroup
      aria-label="유저 추천 정렬"
      value={[value]}
      onValueChange={(next) => {
        const sort = next[0];
        if (!sort || sort === value) return;
        const q = new URLSearchParams(params);
        if (sort === "popular") q.set("sort", "popular");
        else q.delete("sort");
        const query = q.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      }}
      spacing={1}
      className="rounded-full bg-muted p-1"
    >
      {(
        [
          ["latest", "최신순"],
          ["popular", "찜 많은순"],
        ] as const
      ).map(([key, text]) => (
        <ToggleGroupItem
          key={key}
          value={key}
          className="h-9 rounded-full px-5 font-bold text-muted-foreground data-[pressed]:bg-foreground data-[pressed]:text-background"
        >
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function ListView({
  official,
  users,
  sort,
  viewer,
}: {
  official: PackageView[];
  users: PackageView[];
  sort: PackageSort;
  viewer: Viewer;
}) {
  const { paths } = useBox();
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#a86f39]">자취 꿀템을 한 상자에 담았어요</p>
          <h1 className="font-title text-3xl">추천 패키지</h1>
          <p className="text-sm text-muted-foreground">마음에 드는 상자를 열어 보세요. 필요 없는 물건은 빼 둘 수 있어요.</p>
        </div>
        <Link href={paths.create} className={boxLinkClass("kraft", "h-12 px-7")}>
          <PackagePlus />패키지 만들기
        </Link>
      </header>

      <section aria-labelledby="official-title" className="space-y-5">
        <div className="space-y-1">
          <h2 id="official-title" className="text-xl font-bold">
            방한칸 추천
          </h2>
          <p className="text-sm text-muted-foreground">방한칸이 직접 골라 담은 상자예요.</p>
        </div>
        <Shelf packages={official} viewer={viewer} empty="아직 방한칸이 만든 패키지가 없어요." />
      </section>

      <section aria-labelledby="user-title" className="space-y-5 pt-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="space-y-1">
            <h2 id="user-title" className="text-xl font-bold">
              유저 추천
            </h2>
            <p className="text-sm text-muted-foreground">먼저 자취해 본 사람들이 꾸린 상자예요.</p>
          </div>
          <SortToggle value={sort} />
        </div>
        <Shelf packages={users} viewer={viewer} empty="아직 공개된 패키지가 없어요. 첫 패키지를 만들어 볼까요?" cta />
      </section>
    </div>
  );
}
