"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { PackagePlus } from "lucide-react";
import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { PackageSort, PackageView } from "@/types/package";
import { useBox } from "./BoxContext";
import { Carton, ShippingLabel } from "./Carton";
import { LikeControl } from "./LikeControl";
import type { Viewer } from "./model";
import { boxLinkClass } from "./ui";
import s from "./box.module.css";

const OPEN_DELAY = 520;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function BoxCard({ pkg, viewer }: { pkg: PackageView; viewer: Viewer }) {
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

  return (
    <li className="flex flex-col gap-3">
      <Link
        href={href}
        onClick={open}
        aria-label={`${pkg.name} 상자 열기`}
        className={cn(
          "block rounded-[2rem] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background",
          !opening && s.lift,
        )}
      >
        <Carton state={opening ? "opening" : "closed"} className="mt-[calc(10.5%-1.25rem)]" ribbon>
          <ShippingLabel pkg={pkg} />
        </Carton>
      </Link>
      <div className="flex items-center justify-between gap-3 px-2">
        <span className="text-xs font-semibold text-muted-foreground" aria-live="polite">
          {opening ? "테이프를 뜯는 중…" : "눌러서 상자 열기"}
        </span>
        <LikeControl pkg={pkg} viewer={viewer} compact />
      </div>
    </li>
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
            <PackagePlus />첫 상자 싸기
          </Link>
        )}
      </div>
    </div>
  );
}

function Shelf({ packages, viewer, empty, cta }: { packages: PackageView[]; viewer: Viewer; empty: string; cta?: boolean }) {
  if (packages.length === 0) return <EmptyShelf text={empty} cta={cta} />;
  return (
    <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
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
      aria-label="사용자 추천 정렬"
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
          ["popular", "인기순"],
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
    <div className="space-y-16">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="text-sm font-bold text-[#a86f39]">자취 꿀템을 한 상자에 담았어요</p>
          <h1 className="font-title text-3xl">추천 패키지</h1>
          <p className="text-sm text-muted-foreground">마음에 드는 상자를 열어 보세요. 필요 없는 물건은 빼 둘 수 있어요.</p>
        </div>
        <Link href={paths.create} className={boxLinkClass("kraft", "h-12 px-7")}>
          <PackagePlus />새 상자 싸기
        </Link>
      </header>

      <section aria-labelledby="official-title" className="space-y-6">
        <div className="space-y-1">
          <h2 id="official-title" className="text-xl font-bold">
            공식 추천
          </h2>
          <p className="text-sm text-muted-foreground">방한칸이 직접 골라 담은 상자예요.</p>
        </div>
        <Shelf packages={official} viewer={viewer} empty="아직 방한칸이 싼 공식 상자가 없어요." />
      </section>

      <section aria-labelledby="user-title" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 id="user-title" className="text-xl font-bold">
              사용자 추천
            </h2>
            <p className="text-sm text-muted-foreground">먼저 자취해 본 사람들이 꾸린 상자예요.</p>
          </div>
          <SortToggle value={sort} />
        </div>
        <Shelf packages={users} viewer={viewer} empty="아직 공개된 상자가 없어요. 첫 상자를 싸 볼까요?" cta />
      </section>
    </div>
  );
}
