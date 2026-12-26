// A-08 브랜드 비교 (/admin/products/compare?brands=다이소,이케아&range=7d&category=storage)
import { Suspense } from "react";
import Link from "next/link";
import { XIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { compareBrands, listBrandOptions } from "@/lib/admin/brand-compare";
import {
  compareHref,
  MAX_BRANDS,
  type CompareQuery,
  type CompareRange,
} from "@/lib/admin/compare-url";
import { CATEGORIES } from "@/lib/admin/product-input";
import { resolveDashboardRange } from "@/lib/admin/range";
import { cn } from "@/lib/utils";
import { BrandCompare } from "../_components/BrandCompare";
import { BrandPicker } from "../_components/BrandPicker";
import { RetryButton } from "../_components/RetryButton";

type Props = PageProps<"/admin/products/compare">;

const RANGES: { value: CompareRange; label: string }[] = [
  { value: "today", label: "오늘" },
  { value: "7d", label: "최근 7일" },
  { value: "30d", label: "최근 30일" },
];
/** 주소에 브랜드가 없을 때 골라 둘 브랜드 수 */
const DEFAULT_BRANDS = 2;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function BrandComparePage({ searchParams }: Props) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <Link href="/admin/products" className="w-fit text-sm text-muted-foreground hover:underline">
        ‹ 상품 목록
      </Link>
      <h1 className="font-title text-2xl text-foreground">브랜드 비교</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Comparison searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function loadComparison(params: Awaited<Props["searchParams"]>) {
  const rangeValue = RANGES.find(({ value }) => value === first(params.range))?.value ?? "7d";
  const category = CATEGORIES.find((value) => value === first(params.category));
  const range = await resolveDashboardRange({ range: rangeValue });

  try {
    const options = await listBrandOptions(range);
    const requested = new Set(first(params.brands)?.split(",").map((brand) => brand.trim()));
    const known = [...requested].filter((brand) => options.some((item) => item.brand === brand));
    const brands =
      known.length > 0
        ? known.slice(0, MAX_BRANDS)
        : options.slice(0, DEFAULT_BRANDS).map((item) => item.brand);
    const query: CompareQuery = { brands, range: rangeValue, category };
    return { options, query, data: await compareBrands(brands, range, category) };
  } catch (error) {
    console.error("브랜드 비교 조회 실패:", error);
    return null;
  }
}

async function Comparison({ searchParams }: Pick<Props, "searchParams">) {
  const result = await loadComparison(await searchParams);
  if (!result) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">비교 정보를 불러오지 못했어요</p>
        <RetryButton />
      </div>
    );
  }

  const { options, query, data } = result;
  if (options.length === 0) {
    return (
      <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
        비교할 브랜드가 없어요. 상품에 브랜드를 입력해 주세요.
      </p>
    );
  }

  return (
    <>
      <nav aria-label="기간" className="flex gap-2">
        {RANGES.map(({ value, label }) => (
          <Link
            key={value}
            href={compareHref({ ...query, range: value })}
            scroll={false}
            aria-current={value === query.range ? "true" : undefined}
            className={cn(
              buttonVariants({ variant: value === query.range ? "default" : "outline", size: "sm" }),
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">비교할 브랜드</span>
        {query.brands.map((brand) =>
          // 마지막 하나는 뺄 수 없다. 모두 빼면 비교할 것이 없다.
          query.brands.length > 1 ? (
            <Link
              key={brand}
              href={compareHref({ ...query, brands: query.brands.filter((item) => item !== brand) })}
              scroll={false}
              aria-label={`${brand} 빼기`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {brand}
              <XIcon data-icon="inline-end" />
            </Link>
          ) : (
            <span key={brand} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              {brand}
            </span>
          ),
        )}
        <BrandPicker options={options} query={query} />
        <span className="text-sm text-muted-foreground">
          {query.brands.length} / {MAX_BRANDS}
        </span>
      </div>

      <BrandCompare data={data} query={query} />
    </>
  );
}
