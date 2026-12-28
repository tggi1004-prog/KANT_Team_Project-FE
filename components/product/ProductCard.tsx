import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import BhBadge from "@/components/ui/common/BhBadge";
import { formatPrice } from "@/lib/format";
import type { ProductCard as ProductCardData } from "@/types/product";

// 치수가 셋 다 있으면 "가로×깊이×높이 cm", 일부만 있으면 있는 값만 이름을 붙여 보여 줍니다.
function formatSize({ width_cm, depth_cm, height_cm }: ProductCardData) {
  if (width_cm !== null && depth_cm !== null && height_cm !== null) {
    return `${width_cm}×${depth_cm}×${height_cm} cm`;
  }

  const parts = [
    width_cm !== null && `가로 ${width_cm}`,
    depth_cm !== null && `깊이 ${depth_cm}`,
    height_cm !== null && `높이 ${height_cm}`,
  ].filter(Boolean);

  return parts.length > 0 ? `${parts.join(" · ")} cm` : "치수 정보 없음";
}

export default function ProductCard({
  product,
  children,
}: {
  product: ProductCardData;
  children?: React.ReactNode;
}) {
  const soldOut = product.stock === 0;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md">
      <div className="relative aspect-square bg-muted">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={`object-cover transition-transform group-hover:scale-105 ${
              soldOut ? "opacity-50" : ""
            }`}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            이미지 없음
          </div>
        )}
        {soldOut && (
          <BhBadge tone="destructive" className="absolute left-2 top-2">
            품절
          </BhBadge>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="text-xs text-muted-foreground">
          {product.brand ?? product.store}
        </p>
        <h3 className="line-clamp-2 text-sm font-medium">
          <Link
            href={`/products/${product.id}`}
            className="after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary"
          >
            {product.name}
          </Link>
        </h3>
        <p className="font-bold">{formatPrice(product.price)}</p>
        <p className="text-xs text-muted-foreground">{formatSize(product)}</p>
        {(product.rating !== null || product.like_count !== undefined) && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            {product.rating !== null && (
              <span>
                ★ {product.rating.toFixed(1)} ({product.review_count ?? 0})
              </span>
            )}
            {!children && product.like_count !== undefined && (
              <span className="inline-flex items-center gap-0.5">
                <Heart className="size-3" aria-hidden="true" />
                <span className="sr-only">찜</span>
                {product.like_count}
              </span>
            )}
          </p>
        )}
      </div>
      {children}
    </article>
  );
}
