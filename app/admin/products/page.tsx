// A-09 상품 목록 (/admin/products?q=박스&page=2)
import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { STORE_LABELS } from "@/lib/admin/product-input";
import { listAdminProducts, type AdminProduct } from "@/lib/admin/products";
import { formatNumber, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SaleStatusButton } from "./_components/SaleStatusButton";

type SearchParams = PageProps<"/admin/products">["searchParams"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function listHref(q: string, page: number) {
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (page > 1) query.set("page", String(page));
  const text = query.toString();
  return text ? `/admin/products?${text}` : "/admin/products";
}

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="font-title text-2xl text-foreground">상품 관리</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = first(params.q)?.replaceAll("\0", "").trim().slice(0, 50) ?? "";
  const requested = Number(first(params.page));
  const page = Number.isSafeInteger(requested) && requested >= 1 ? requested : 1;
  const { items, total, totalPages, current } = await listAdminProducts({ q, page });

  return (
    <>
      <div className="flex items-center gap-3">
        <Form action="/admin/products" className="flex w-full max-w-md gap-2">
          <input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            maxLength={50}
            aria-label="상품 이름 검색"
            placeholder="상품 이름 검색"
            className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm"
          />
          <Button type="submit" variant="outline">
            검색
          </Button>
        </Form>
        <Link
          href="/admin/products/compare"
          className={cn(buttonVariants({ variant: "outline" }), "ml-auto")}
        >
          브랜드 비교
        </Link>
        <Link href="/admin/products/new" className={cn(buttonVariants())}>
          <PlusIcon data-icon="inline-start" />
          상품 등록
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyList q={q} />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {q ? `"${q}" 검색 결과` : "전체"} {formatNumber(total)}개 (숨김 포함)
          </p>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>상품</TableHead>
                  <TableHead>판매처</TableHead>
                  <TableHead className="text-right">가격</TableHead>
                  <TableHead className="text-right">재고</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((product) => (
                  <ProductRow key={product.id} product={product} />
                ))}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && <Pagination q={q} current={current} totalPages={totalPages} />}
        </>
      )}
    </>
  );
}

function ProductRow({ product }: { product: AdminProduct }) {
  const hidden = product.sale_status === "hidden";
  return (
    <TableRow>
      <TableCell
        className={cn("max-w-96 truncate font-medium", hidden && "text-muted-foreground")}
        title={product.name}
      >
        {product.name}
      </TableCell>
      <TableCell>{STORE_LABELS[product.store]}</TableCell>
      <TableCell className="text-right tabular-nums">{formatPrice(product.price)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(product.stock)}</TableCell>
      <TableCell>
        <StatusBadge product={product} />
      </TableCell>
      <TableCell>
        <div className="flex items-start gap-2">
          <Link
            href={`/admin/products/${product.id}/edit`}
            aria-label={`${product.name} 수정`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            수정
          </Link>
          <SaleStatusButton
            id={product.id}
            name={product.name}
            status={product.sale_status}
            packageCount={product.packageCount}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}

/** 품절은 저장된 값이 아니라 "판매중인데 재고가 0"인 상태다. */
function StatusBadge({ product }: { product: AdminProduct }) {
  if (product.sale_status === "hidden") {
    return <Badge className="bg-muted-foreground text-background">숨김</Badge>;
  }
  return product.stock === 0 ? (
    <Badge variant="destructive">품절</Badge>
  ) : (
    <Badge variant="outline">판매중</Badge>
  );
}

function EmptyList({ q }: { q: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed py-16 text-sm text-muted-foreground">
      <p>{q ? `"${q}" 검색 결과가 없어요` : "아직 등록한 상품이 없어요"}</p>
      <Link
        href={q ? "/admin/products" : "/admin/products/new"}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        {q ? "전체 상품 보기" : "상품 등록"}
      </Link>
    </div>
  );
}

function Pagination({ q, current, totalPages }: { q: string; current: number; totalPages: number }) {
  // 현재 페이지 주변으로 최대 5개의 번호를 보여 준다.
  const start = Math.max(1, Math.min(current - 2, totalPages - 4));
  const numbers = Array.from({ length: Math.min(5, totalPages) }, (_, index) => start + index);
  const style = (active = false) =>
    cn(buttonVariants({ variant: active ? "default" : "outline", size: "sm" }));

  return (
    <nav aria-label="페이지" className="flex justify-center gap-2">
      {current > 1 && (
        <Link href={listHref(q, current - 1)} aria-label="이전 페이지" className={style()}>
          ‹
        </Link>
      )}
      {numbers.map((number) => (
        <Link
          key={number}
          href={listHref(q, number)}
          aria-current={number === current ? "page" : undefined}
          className={style(number === current)}
        >
          {number}
        </Link>
      ))}
      {current < totalPages && (
        <Link href={listHref(q, current + 1)} aria-label="다음 페이지" className={style()}>
          ›
        </Link>
      )}
    </nav>
  );
}
