import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BrandComparison, BrandStat, ComparedProduct } from "@/lib/admin/brand-compare";
import { compareHref, type CompareQuery } from "@/lib/admin/compare-url";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/admin/product-input";
import { formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

/** 목록마다 먼저 보여 줄 상품 수 */
const LIST_LIMIT = 10;

/** A-08 비교 결과: 브랜드 성적, 주력 후보, 보완 필요 */
export function BrandCompare({ data, query }: { data: BrandComparison; query: CompareQuery }) {
  return (
    <>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-2 font-medium">브랜드 성적</h2>
        <StatsTable stats={data.stats} />
      </section>

      <nav aria-label="분류" className="flex flex-wrap gap-2">
        {[undefined, ...CATEGORIES].map((category) => (
          <Link
            key={category ?? "all"}
            href={compareHref({ ...query, category })}
            scroll={false}
            aria-current={category === query.category ? "true" : undefined}
            className={cn(
              buttonVariants({
                variant: category === query.category ? "default" : "outline",
                size: "sm",
              }),
            )}
          >
            {category ? CATEGORY_LABELS[category] : "전체"}
          </Link>
        ))}
      </nav>

      {data.hasProducts ? (
        <div className="grid grid-cols-2 items-start gap-4">
          <ProductSection
            title="주력 후보"
            description="보완할 이유가 없는 상품을 많이 팔린 순서로 보여 줘요"
            products={data.strong}
            empty={
              data.hasSales
                ? "팔린 상품이 모두 보완 필요에 있어요"
                : "이 기간에는 판매가 없어요. 기간을 넓혀 보세요."
            }
            renderItem={(product, index) => <StrongItem product={product} rank={index + 1} />}
          />
          <ProductSection
            title="보완 필요"
            description="보완할 이유가 많은 순서로 보여 줘요"
            products={data.weak}
            empty="지금 보완할 상품이 없어요"
            renderItem={(product) => <WeakItem product={product} />}
          />
        </div>
      ) : (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          고른 브랜드에는 이 분류의 상품이 없어요
        </p>
      )}
    </>
  );
}

function StatsTable({ stats }: { stats: BrandStat[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>브랜드</TableHead>
          <TableHead className="text-right">판매 수량</TableHead>
          <TableHead className="text-right">지난 기간보다</TableHead>
          <TableHead className="text-right">매출(할인 전)</TableHead>
          <TableHead className="text-right">평균 평점</TableHead>
          <TableHead className="text-right">품절 상품</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stats.map((stat) => (
          <TableRow key={stat.brand} className="tabular-nums">
            <TableCell className="font-medium">{stat.brand}</TableCell>
            <TableCell className="text-right">{formatNumber(stat.sold)}개</TableCell>
            <TableCell className="text-right">{changeText(stat)}</TableCell>
            <TableCell className="text-right">{formatPrice(stat.revenue)}</TableCell>
            <TableCell className="text-right">{ratingText(stat.rating)}</TableCell>
            <TableCell className="text-right">{formatNumber(stat.soldOut)}개</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function changeText({ sold, previousSold }: BrandStat) {
  if (previousSold === 0) return sold > 0 ? "새 판매" : "-";
  const percent = Math.round((Math.abs(sold - previousSold) / previousSold) * 100);
  if (percent === 0) return "변화 없음";
  return `${sold > previousSold ? "▲" : "▼"} ${formatNumber(percent)}%`;
}

function ratingText(rating: number | null) {
  return rating === null ? "평점 없음" : `★ ${rating.toFixed(1)}`;
}

function ProductSection({
  title,
  description,
  products,
  empty,
  renderItem,
}: {
  title: string;
  description: string;
  products: ComparedProduct[];
  empty: string;
  renderItem: (product: ComparedProduct, index: number) => ReactNode;
}) {
  const rest = products.slice(LIST_LIMIT);
  const item = (product: ComparedProduct, index: number) => (
    <li key={product.id} className="flex items-start gap-3 border-t py-3 text-sm">
      {renderItem(product, index)}
    </li>
  );
  return (
    <section className="min-w-0 rounded-xl border bg-card p-5">
      <h2 className="font-medium">
        {title} <span className="text-muted-foreground">{formatNumber(products.length)}</span>
      </h2>
      <p className="mt-1 mb-3 text-sm text-muted-foreground">{description}</p>
      {products.length === 0 ? (
        <p className="border-t py-8 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ol>{products.slice(0, LIST_LIMIT).map(item)}</ol>
      )}
      {rest.length > 0 && (
        <details>
          <summary className="cursor-pointer border-t pt-3 text-sm text-muted-foreground">
            나머지 {formatNumber(rest.length)}개 보기
          </summary>
          <ol className="mt-3">
            {rest.map((product, index) => item(product, index + LIST_LIMIT))}
          </ol>
        </details>
      )}
    </section>
  );
}

function ProductLink({ product }: { product: ComparedProduct }) {
  return (
    <Link
      href={`/admin/products/${product.id}/edit`}
      className="block truncate font-medium hover:underline"
      title={product.name}
    >
      {product.name}
    </Link>
  );
}

function StrongItem({ product, rank }: { product: ComparedProduct; rank: number }) {
  return (
    <>
      <span className="w-5 text-muted-foreground tabular-nums">{rank}</span>
      <div className="min-w-0 flex-1">
        <ProductLink product={product} />
        <p className="mt-1 text-muted-foreground">
          {product.brand} · {formatPrice(product.price)} · {ratingText(product.rating)} · 재고{" "}
          {formatNumber(product.stock)}
        </p>
      </div>
      <span className="font-medium whitespace-nowrap tabular-nums">
        {formatNumber(product.sold)}개
      </span>
    </>
  );
}

function WeakItem({ product }: { product: ComparedProduct }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <ProductLink product={product} />
        <p className="mt-1 text-muted-foreground">
          {product.brand} · 판매 {formatNumber(product.sold)}개 · 재고 {formatNumber(product.stock)}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {product.reasons.map((reason) => (
            <Badge key={reason} variant="destructive">
              {reason}
            </Badge>
          ))}
        </div>
      </div>
      <Link
        href={`/admin/products/${product.id}/edit`}
        aria-label={`${product.name} 수정`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        수정
      </Link>
    </>
  );
}
