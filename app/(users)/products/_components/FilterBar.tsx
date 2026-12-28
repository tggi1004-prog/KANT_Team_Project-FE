"use client";
import {
  useState,
  useRef,
  useEffect,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Check,
  LayoutGrid,
  Ruler,
  Tag,
  Coins,
  X,
  RotateCcw,
  Search,
  type LucideIcon,
} from "lucide-react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CATEGORIES, listHref, type ProductFilters } from "../filters";
import DimensionFilter from "./DimensionFilter";
import { BrandFilter, PriceFilter } from "./SalesFilter";

type Field = "category" | "size" | "brand" | "price";
type Props = {
  applied: ProductFilters;
  brands: string[];
  planner?: string;
  auto?: string;
};

function priceLabel({ minPrice: min, maxPrice: max }: ProductFilters) {
  if (min !== undefined && max !== undefined)
    return (
      min.toLocaleString("ko-KR") + "~" + max.toLocaleString("ko-KR") + "원"
    );
  if (min !== undefined) return min.toLocaleString("ko-KR") + "원 이상";
  if (max !== undefined) return max.toLocaleString("ko-KR") + "원 이하";
}

function href(
  { q, category, sort, brand, minPrice, maxPrice, shelf }: ProductFilters,
  planner?: string,
  auto?: string,
) {
  return listHref({
    q,
    category,
    sort,
    planner,
    auto: category === "storage" ? auto : undefined,
    brand,
    minPrice,
    maxPrice,
    ...shelf,
  });
}

const clearButton =
  "grid h-full w-11 sm:w-9 shrink-0 cursor-pointer disabled:cursor-default place-items-center rounded-full hover:bg-primary/10 focus-visible:-outline-offset-2";
const active = "border-primary/35 bg-primary/10 font-semibold text-primary";
export default function FilterBar({ applied, brands, planner, auto }: Props) {
  const { q, category, shelf, brand } = applied;
  const router = useRouter();
  const [open, setOpen] = useState<Field | null>(
    applied.invalid ? "price" : null,
  );
  const [pending, start] = useTransition();
  const rail = useRef<HTMLDivElement>(null);
  const price = priceLabel(applied);
  const categoryLabel = CATEGORIES.find((c) => c.value === category)?.label;
  const size = shelf
    ? [shelf.width, shelf.depth, shelf.height].join("×") +
      " cm" +
      (shelf.gap ? " · 1cm 여유" : "")
    : undefined;
  const selectedBrand =
    brand.length > 1 ? brand[0] + " 외 " + (brand.length - 1) : brand[0];
  const filtered = !!(q || category || shelf || brand.length || price);

  useEffect(() => {
    const close = () => setOpen(null);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);
  function update(changes: Partial<ProductFilters>) {
    setOpen(null);
    const next = href({ ...applied, ...changes }, planner, auto);
    if (next !== href(applied, planner, auto))
      start(() => router.push(next, { scroll: false }));
  }
  function control(
    field: Field,
    label: string,
    Icon: LucideIcon,
    value: string | undefined,
    clear: Partial<ProductFilters> | null,
    editor: ReactNode,
  ) {
    const expanded = open === field;
    const summary = field === "brand" ? brand.join(", ") : value;
    const name = summary ? label + " · " + summary : label;
    return (
      <Popover
        key={field}
        open={expanded}
        onOpenChange={(next) => {
          setOpen((old) => (next ? field : old === field ? null : old));
          if (next)
            rail.current
              ?.querySelector('[data-filter="' + field + '"]')
              ?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      >
        <div
          data-filter={field}
          className={
            "flex h-11 shrink-0 items-center rounded-full border transition-colors sm:h-10 " +
            (expanded
              ? "border-primary bg-primary font-semibold text-primary-foreground"
              : value
                ? active
                : "border-border bg-card text-foreground hover:border-primary/50")
          }
        >
          <PopoverTrigger
            title={name}
            disabled={pending}
            aria-label={name}
            className={
              "flex h-full cursor-pointer disabled:cursor-default items-center gap-1.5 rounded-full pl-3.5 text-sm whitespace-nowrap focus-visible:-outline-offset-2 " +
              (value ? "pr-0" : "pr-3")
            }
          >
            <Icon
              size={15}
              aria-hidden
              className={expanded ? "" : "text-primary"}
            />
            <span className="max-w-48 truncate">{value ?? label}</span>
            <ChevronDown
              aria-hidden
              size={14}
              className={
                "opacity-70 transition-transform " +
                (expanded ? "rotate-180" : "")
              }
            />
          </PopoverTrigger>
          {value && clear && (
            <button
              className={clearButton}
              disabled={pending}
              aria-label={label + " 해제"}
              onClick={(e) => {
                e.currentTarget.parentElement
                  ?.querySelector("button")
                  ?.focus({ preventScroll: true });
                update(clear);
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>
        <PopoverContent
          align={field === "price" ? "end" : "start"}
          sideOffset={7}
          aria-label={label}
          className={
            "max-h-[min(24rem,var(--available-height))] max-w-[calc(100vw-2rem)] gap-0 overflow-y-auto rounded-2xl border border-border bg-card p-2 shadow-lg shadow-foreground/10 ring-0 " +
            (field === "category" ? "w-48" : "w-80")
          }
        >
          {editor}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div
      ref={rail}
      role="group"
      aria-label="상품 필터"
      aria-busy={pending}
      className="-my-1 flex min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:thin] max-lg:-mx-4 max-lg:scroll-px-4 max-lg:px-4"
    >
      {control(
        "category",
        "카테고리",
        LayoutGrid,
        categoryLabel,
        { category: undefined },
        [{ value: undefined, label: "전체" }, ...CATEGORIES].map((c) => (
          <button
            key={c.label}
            aria-pressed={category === c.value}
            onClick={() => update({ category: c.value })}
            className="flex min-h-11 sm:min-h-10 cursor-pointer items-center justify-between rounded-lg px-3 hover:bg-muted aria-pressed:bg-primary/10 aria-pressed:font-semibold aria-pressed:text-primary"
          >
            {c.label}
            {category === c.value && <Check size={15} />}
          </button>
        )),
      )}
      {control(
        "size",
        "치수",
        Ruler,
        size,
        { shelf: undefined },
        <DimensionFilter shelf={shelf} apply={(shelf) => update({ shelf })} />,
      )}
      {control(
        "brand",
        "브랜드",
        Tag,
        selectedBrand,
        { brand: [] },
        <BrandFilter
          brands={brands}
          selected={brand}
          apply={(brand) => {
            if (
              brand.length === applied.brand.length &&
              brand.every((b) => applied.brand.includes(b))
            )
              setOpen(null);
            else update({ brand });
          }}
        />,
      )}
      {control(
        "price",
        "가격",
        Coins,
        price,
        { minPrice: undefined, maxPrice: undefined },
        <PriceFilter applied={applied} apply={update} />,
      )}
      {q && (
        <button
          title={q}
          disabled={pending}
          className={
            "flex h-11 shrink-0 cursor-pointer disabled:cursor-default items-center gap-2 rounded-full border px-3 text-sm sm:h-10 " +
            active
          }
          aria-label={q + " 검색어 해제"}
          onClick={() => update({ q: undefined })}
        >
          <Search size={15} />
          <span className="max-w-32 truncate">{q}</span>
          <X size={15} />
        </button>
      )}
      {filtered && (
        <button
          aria-label="필터 초기화"
          disabled={pending}
          className="flex h-11 shrink-0 cursor-pointer disabled:cursor-default items-center gap-1 px-2 ml-auto text-sm text-muted-foreground hover:text-primary sm:h-10"
          onClick={() =>
            update({
              q: undefined,
              category: undefined,
              shelf: undefined,
              brand: [],
              minPrice: undefined,
              maxPrice: undefined,
            })
          }
        >
          <RotateCcw size={14} />
          초기화
        </button>
      )}
      {pending && (
        <p role="status" className="sr-only">
          상품을 찾고 있어요…
        </p>
      )}
    </div>
  );
}
