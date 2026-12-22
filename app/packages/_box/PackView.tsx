"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition, type DragEvent } from "react";
import { ArrowDown, ArrowLeft, Check, PackageCheck, Plus, Search } from "lucide-react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { formatPrice } from "@/lib/format";
import { PACKAGE_LIMITS, summarizeLines, unavailableReason } from "@/lib/package-total";
import type { ProductCategory } from "@/types/db";
import type { PackageProduct, PackageView } from "@/types/package";
import { useBox } from "./BoxContext";
import { Carton, type CartonState } from "./Carton";
import { DeleteBoxButton } from "./DeleteBoxButton";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  draftFrom,
  draftProblem,
  emptyDraft,
  linesOf,
  toInput,
  withQty,
  type Draft,
  type Viewer,
} from "./model";
import { NameExamples } from "./NameExamples";
import { BoxButton, CopyLinkButton, KindBadge, ProductThumb, QtyStepper, Receipt, ReasonTag, boxLinkClass } from "./ui";
import s from "./box.module.css";

type Category = ProductCategory | "all";

const CATEGORY_OPTIONS: [Category, string][] = [["all", "전체"], ...CATEGORIES.map((c) => [c, CATEGORY_LABELS[c]] as [Category, string])];

function useCatalog(products: PackageProduct[]) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("all");
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || (p.brand ?? "").toLowerCase().includes(q)),
    );
  }, [products, query, category]);
  return { query, setQuery, category, setCategory, items };
}

function Shelf({
  products,
  draft,
  onAdd,
}: {
  products: PackageProduct[];
  draft: Draft;
  onAdd: (p: PackageProduct) => void;
}) {
  const catalog = useCatalog(products);
  return (
    <section aria-labelledby="shelf-title" className="min-w-0 space-y-5">
      <div className="space-y-1">
        <h2 id="shelf-title" className="text-xl font-bold">
          물건 고르기
        </h2>
        <p className="text-sm text-muted-foreground">담기를 누르거나 상자로 끌어다 놓으세요.</p>
      </div>
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="물건 이름 검색"
            type="search"
            value={catalog.query}
            onChange={(e) => catalog.setQuery(e.target.value)}
            placeholder="물건 이름이나 브랜드로 찾기"
            className="h-12 rounded-full bg-card pl-12 pr-5 ring-1 ring-border"
          />
        </div>
        <ToggleGroup
          aria-label="카테고리"
          value={[catalog.category]}
          onValueChange={(next) => {
            if (next[0]) catalog.setCategory(next[0] as Category);
          }}
          spacing={1}
          className="flex-wrap"
        >
          {CATEGORY_OPTIONS.map(([key, text]) => (
            <ToggleGroupItem
              key={key}
              value={key}
              className="h-9 rounded-full bg-card px-4 font-semibold text-muted-foreground ring-1 ring-border data-[pressed]:bg-foreground data-[pressed]:text-background data-[pressed]:ring-foreground"
            >
              {text}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {catalog.items.length === 0 ? (
        <p className="rounded-[2rem] border-2 border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          찾는 물건이 없어요.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {catalog.items.map((p) => {
            const reason = unavailableReason(p);
            const packed = draft.qty[p.id] ?? 0;
            return (
              <li
                key={p.id}
                draggable={!reason}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", String(p.id));
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className={cn(
                  "flex flex-col gap-2.5 rounded-[1.75rem] bg-card p-3 shadow-sm ring-1 ring-border",
                  packed > 0 && "ring-2 ring-[#b97f45]",
                  !reason && "cursor-grab active:cursor-grabbing",
                )}
              >
                <ProductThumb
                  product={p}
                  className={cn("aspect-square w-full rounded-[1.25rem] ring-1 ring-border/60", reason && "opacity-60 grayscale")}
                  sizes="(min-width: 1280px) 180px, 45vw"
                />
                <div className="min-w-0 flex-1 space-y-1 px-1">
                  {p.brand && <p className="text-[11px] font-semibold text-muted-foreground">{p.brand}</p>}
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.name}</p>
                  <p className="font-extrabold tabular-nums">{formatPrice(p.price)}</p>
                  <ReasonTag product={p} />
                </div>
                <BoxButton
                  tone={packed > 0 ? "soft" : "kraft"}
                  disabled={!!reason}
                  onClick={() => onAdd(p)}
                  aria-label={reason ? `${p.name} ${reason === "sold_out" ? "품절" : "판매 중단"}이라 담을 수 없어요` : `${p.name} 상자에 담기${packed ? `, 지금 ${packed}개` : ""}`}
                  className="h-10 w-full px-3 text-xs"
                >
                  {packed > 0 ? (
                    <>
                      <Plus />
                      하나 더 · 담김 {packed}
                    </>
                  ) : (
                    "상자에 담기"
                  )}
                </BoxButton>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function withPackedProducts(products: PackageProduct[], editing?: PackageView) {
  if (!editing) return products;
  const known = new Set(products.map((p) => p.id));
  return [...products, ...editing.lines.map((l) => l.product).filter((p) => !known.has(p.id))];
}

export function PackView({
  products: shelfProducts,
  viewer,
  editing,
}: {
  products: PackageProduct[];
  viewer: Viewer;
  editing?: PackageView;
}) {
  const { actions, paths } = useBox();
  const products = useMemo(() => withPackedProducts(shelfProducts, editing), [shelfProducts, editing]);
  const [needLogin, setNeedLogin] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => (editing ? draftFrom(editing) : emptyDraft()));
  const [bump, setBump] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const [sealedId, setSealedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const lines = linesOf(draft.qty, products);
  const problem = draftProblem(draft, products);
  const summary = summarizeLines(lines);
  const cartonState: CartonState = sealedId ? "sealing" : "open";

  const add = (p: PackageProduct) => {
    if (unavailableReason(p)) return;
    const already = draft.qty[p.id] ?? 0;
    if (!already && lines.length >= PACKAGE_LIMITS.kindsMax) {
      setAnnounce(`한 상자에는 ${PACKAGE_LIMITS.kindsMax}종까지 담을 수 있어요.`);
      return;
    }
    setDraft((d) => ({ ...d, qty: withQty(d.qty, p.id, already + 1) }));
    setBump((b) => b + 1);
    setAnnounce(`${p.name}을(를) 상자에 담았어요. 지금 ${already + 1}개.`);
  };

  const pickName = (name: string) => {
    setDraft((d) => ({ ...d, name }));
    setAnnounce(`이름 칸에 ${name}을(를) 채웠어요.`);
    const input = nameRef.current;
    if (!input) return;
    input.focus();
    requestAnimationFrame(() => input.setSelectionRange(name.length, name.length));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const p = products.find((x) => x.id === Number(e.dataTransfer.getData("text/plain")));
    if (p) add(p);
  };

  const submit = () => {
    setTriedSubmit(true);
    setError(null);
    if (!viewer) {
      setNeedLogin(true);
      return;
    }
    if (problem) return;
    startTransition(async () => {
      const input = toInput(draft);
      const result = editing ? await actions.update(editing.id, input) : await actions.create(input);
      if (!result.ok) {
        if (result.code === "unauthenticated") setNeedLogin(true);
        else setError(result.message);
        return;
      }
      setSealedId(result.data.id);
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  };

  const title = editing ? "상자 다시 싸기" : "새 상자 싸기";

  return (
    <div className="space-y-8">
      <Link href={editing ? paths.detail(editing.id) : paths.list} className={boxLinkClass("ghost", "-ml-4 h-10 px-4")}>
        <ArrowLeft />
        {editing ? "상자로 돌아가기" : "상자 목록"}
      </Link>
      <header className={cn("space-y-2", sealedId && "text-center")}>
        <h1 className="font-title text-3xl">{sealedId ? (editing ? "다시 봉했어요" : "상자를 봉했어요") : title}</h1>
        <p className="text-sm text-muted-foreground">
          {sealedId
            ? "송장이 붙었어요. 링크를 보내면 누구나 같은 상자를 열어 볼 수 있어요."
            : "필요한 물건을 상자에 담고 테이프로 봉하면 공개돼요."}
        </p>
      </header>

      <div className={cn(sealedId ? "mx-auto max-w-[460px]" : "grid gap-10 lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-14")}>
        <div id="packing-box" className={cn("min-w-0 scroll-mt-20 space-y-5 lg:sticky lg:top-20 lg:-mx-3 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-x-hidden lg:overflow-y-auto lg:px-3 lg:pb-6", !sealedId && "max-lg:order-2")}>
          <div
            onDragOver={(e) => {
              if (sealedId) return;
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn("mt-14 rounded-[2rem] transition-shadow", dragOver && "ring-4 ring-ring/60 ring-offset-4 ring-offset-background")}
          >
            <Carton state={cartonState}>
              <div key={bump} className={bump && !sealedId ? s.bump : undefined}>
                {sealedId ? (
                  <SealedLabel draft={draft} path={paths.detail(sealedId)} total={summary.total} kinds={summary.kindCount} count={summary.itemCount} />
                ) : (
                  <div className={cn(s.hole, "mt-5 min-h-40 rounded-[1.25rem] p-2.5")}>
                    {lines.length === 0 ? (
                      <p className="px-4 py-14 text-center text-sm font-semibold text-[#fffaf0]">
                        빈 상자예요.
                        <br />
                        물건을 담아 보세요.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {lines.map(({ product, quantity }) => (
                          <li
                            key={product.id}
                            className={cn(
                              "flex items-center gap-2.5 rounded-[1.1rem] bg-card p-2",
                              s.dropIn,
                              unavailableReason(product) && "ring-2 ring-destructive",
                            )}
                          >
                            <ProductThumb product={product} className="size-12 rounded-xl ring-1 ring-border/60" sizes="48px" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">{product.name}</p>
                              <p className="text-xs text-muted-foreground tabular-nums">
                                {formatPrice(product.price)} × {quantity}
                              </p>
                              <ReasonTag product={product} className="mt-1" />
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <QtyStepper
                                label={product.name}
                                disabled={!!unavailableReason(product)}
                                value={quantity}
                                onChange={(q) => setDraft((d) => ({ ...d, qty: withQty(d.qty, product.id, Math.max(1, q)) }))}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setDraft((d) => ({ ...d, qty: withQty(d.qty, product.id, 0) }));
                                  setAnnounce(`${product.name}을(를) 꺼냈어요.`);
                                }}
                                aria-label={`${product.name} 꺼내기`}
                                className="h-8 rounded-full px-3 text-xs font-bold text-secondary outline-none hover:bg-secondary/10 focus-visible:ring-3 focus-visible:ring-ring/40"
                              >
                                꺼내기
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </Carton>
          </div>
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
          <Receipt lines={lines} label={sealedId ? "봉한 상자" : "상자 안"} />

          {sealedId ? (
            <div className="flex flex-wrap gap-2">
              <Link href={paths.detail(sealedId)} className={boxLinkClass("primary")}>
                <PackageCheck />
                공개된 상자 열어 보기
              </Link>
              <Link href={paths.list} className={boxLinkClass("soft")}>
                상자 목록
              </Link>
            </div>
          ) : (
            <form
              className="space-y-5 rounded-[2rem] bg-card p-6 shadow-sm ring-1 ring-border"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="box-name" className="px-1 font-bold">
                  상자 이름
                </Label>
                <Input
                  ref={nameRef}
                  id="box-name"
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  maxLength={PACKAGE_LIMITS.nameMax}
                  placeholder="예: 나의 첫 주방"
                  aria-invalid={triedSubmit && !draft.name.trim() ? true : undefined}
                  className="h-12 rounded-full bg-background px-5 ring-1 ring-border"
                />
                <NameExamples current={draft.name} onPick={pickName} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="box-desc" className="px-1 font-bold">
                  설명 <span className="font-normal text-muted-foreground">(선택)</span>
                </Label>
                <Textarea
                  id="box-desc"
                  value={draft.description}
                  onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                  maxLength={PACKAGE_LIMITS.descriptionMax}
                  placeholder="어떤 사람에게 맞는 상자인지 적어 주세요."
                  className="min-h-24 rounded-[1.5rem] bg-background px-5 py-3 ring-1 ring-border"
                />
              </div>
              {viewer?.isAdmin && !editing && (
                <label className="flex cursor-pointer items-center gap-3 rounded-[1.25rem] bg-muted/60 px-4 py-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.isOfficial}
                    onChange={(e) => setDraft((d) => ({ ...d, isOfficial: e.target.checked }))}
                    className="size-4 accent-primary"
                  />
                  공식 추천으로 등록
                  <KindBadge official className="ml-auto" />
                </label>
              )}
              <p className="px-1 text-xs text-muted-foreground">등록하면 누구나 볼 수 있어요.</p>
              {needLogin && (
                <p role="alert" className="rounded-[1.25rem] bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground">
                  상자를 봉하려면{" "}
                  <Link href="/login" className="text-secondary underline underline-offset-2">
                    로그인
                  </Link>
                  이 필요해요. 담은 물건은 로그인 후 다시 담아야 해요.
                </p>
              )}
              {(error || (triedSubmit && problem)) && (
                <p role="alert" className="rounded-[1.25rem] bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
                  {error ?? problem}
                </p>
              )}
              <BoxButton type="submit" tone="kraft" className="h-12 w-full text-base" aria-busy={pending} disabled={pending}>
                <Check />
                {pending ? "테이프 붙이는 중…" : editing ? "다시 봉하기" : "테이프로 봉하고 공개하기"}
              </BoxButton>
              {editing && (
                <div className="flex justify-center border-t border-dashed border-border pt-5">
                  <DeleteBoxButton id={editing.id} name={editing.name} />
                </div>
              )}
            </form>
          )}
        </div>

        {!sealedId && (
          <div className="min-w-0 max-lg:order-1">
            <Shelf products={products} draft={draft} onAdd={add} />
          </div>
        )}
      </div>

      {!sealedId && (
        <a
          href="#packing-box"
          className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between gap-3 rounded-full bg-foreground px-5 py-3 text-background shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/60 lg:hidden"
        >
          <span className="text-sm">
            상자 안 <b className="tabular-nums">{summary.kindCount}종 {summary.itemCount}개</b>
          </span>
          <span className="flex items-center gap-1.5 text-sm font-extrabold tabular-nums">
            {formatPrice(summary.total)}
            <ArrowDown className="size-4" />
          </span>
        </a>
      )}
    </div>
  );
}

function SealedLabel({
  draft,
  path,
  total,
  kinds,
  count,
}: {
  draft: Draft;
  path: string;
  total: number;
  kinds: number;
  count: number;
}) {
  return (
    <div className={cn(s.label, s.slapIn, "mt-5 space-y-3 p-5")}>
      <div className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-2.5">
        <span className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground">송장 · 공개됨</span>
        <KindBadge official={draft.isOfficial} />
      </div>
      <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-y-2 text-sm">
        <dt className="text-muted-foreground">이름</dt>
        <dd className="font-bold">{draft.name.trim()}</dd>
        <dt className="text-muted-foreground">작성자</dt>
        <dd>나</dd>
        <dt className="text-muted-foreground">내용물</dt>
        <dd className="tabular-nums">
          {kinds}종 {count}개 · <b>{formatPrice(total)}</b>
        </dd>
        <dt className="text-muted-foreground">링크</dt>
        <dd className="break-all text-xs font-semibold">{`${window.location.origin}${path}`}</dd>
      </dl>
      <CopyLinkButton path={path} className="w-full" />
    </div>
  );
}
