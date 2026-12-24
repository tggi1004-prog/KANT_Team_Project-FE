"use client";

import { useRouter } from "next/navigation";
import type { ProductSort } from "@/types/product";

const LABELS: Record<ProductSort, string> = {
  latest: "최신순",
  price_asc: "가격 낮은순",
  price_desc: "가격 높은순",
  popular: "인기순",
};

// hrefs: 정렬별로 이동할 주소 (서버에서 만들어 넘겨줌)
export default function SortSelect({
  value,
  hrefs,
}: {
  value: ProductSort;
  hrefs: Record<ProductSort, string>;
}) {
  const router = useRouter();

  return (
    <select
      aria-label="정렬"
      value={value}
      onChange={(e) => router.push(hrefs[e.target.value as ProductSort])}
      className="h-10 cursor-pointer rounded-lg border border-input bg-card px-3 text-sm"
    >
      {Object.entries(LABELS).map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}
