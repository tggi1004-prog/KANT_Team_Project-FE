"use client";

import Image from "next/image";
import Link from "next/link";
import { Package } from "lucide-react";
import { useState } from "react";

type Props = {
  productId: number | null;
  imageUrl: string | null;
  name: string;
};

// 상품이 숨김·삭제되어도 주문 내역은 남기고, 이미지가 없으면 기본 아이콘을 표시한다.
export default function OrderProductImage({ productId, imageUrl, name }: Props) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const thumbnail = (
    <span className="relative grid size-16 place-items-center overflow-hidden rounded-lg border border-border bg-white">
      {imageUrl && imageUrl !== failedUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          unoptimized
          className="object-contain p-1"
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <Package className="text-muted-foreground" aria-hidden />
      )}
    </span>
  );

  if (!productId) return <span className="shrink-0">{thumbnail}</span>;

  return (
    <Link
      href={"/products/" + productId}
      aria-label={name + " 상품 상세 보기"}
      className="relative z-10 shrink-0 rounded-lg hover:ring-2 hover:ring-primary focus-visible:ring-2 focus-visible:ring-primary"
    >
      {thumbnail}
    </Link>
  );
}
