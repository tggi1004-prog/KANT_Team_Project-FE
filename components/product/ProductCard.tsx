import Image from "next/image";
import Link from "next/link";
import BhBadge from "@/components/ui/common/BhBadge";
import { formatPrice } from "@/lib/format";
import type { ProductCard as ProductCardData } from "@/types/product";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const soldOut = product.stock === 0;

  return (
    <Link
      href={`/products/${product.id}`}
      className="group block overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
    >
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
        <h3 className="line-clamp-2 text-sm font-medium">{product.name}</h3>
        <p className="font-bold">{formatPrice(product.price)}</p>
        {product.rating !== null && (
          <p className="text-xs text-muted-foreground">
            ★ {product.rating.toFixed(1)} ({product.review_count ?? 0})
          </p>
        )}
      </div>
    </Link>
  );
}
