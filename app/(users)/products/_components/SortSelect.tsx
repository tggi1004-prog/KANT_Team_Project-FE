"use client";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { ProductSort } from "@/types/product";
import { SORTS } from "../filters";

export const sortLabels: Record<ProductSort, string> = {
  latest: "최신순",
  price_asc: "가격 낮은순",
  price_desc: "가격 높은순",
  popular: "추천순",
};

export default function SortSelect({
  value = "latest",
}: {
  value?: ProductSort;
}) {
  const router = useRouter();
  return (
    <label className="relative flex items-center">
      <select
        aria-label="정렬"
        value={value}
        onChange={(e) => {
          const url = new URL(location.href);
          url.searchParams.set("sort", e.target.value);
          url.searchParams.delete("page");
          router.push(url.pathname + url.search, { scroll: false });
        }}
        className="min-h-11 cursor-pointer appearance-none rounded-xl bg-transparent pl-2 pr-5 text-sm font-medium"
      >
        {SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {sortLabels[sort]}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        size={15}
        className="pointer-events-none absolute right-0"
      />
    </label>
  );
}
