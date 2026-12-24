"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { BrandOption } from "@/lib/admin/brand-compare";
import { compareHref, MAX_BRANDS, type CompareQuery } from "@/lib/admin/compare-url";
import { formatNumber } from "@/lib/format";

/** 검색하기 전에 보여 줄 브랜드 수 */
const TOP_COUNT = 10;

/** A-08 비교할 브랜드를 검색해서 고르는 창 */
export function BrandPicker({ options, query }: { options: BrandOption[]; query: CompareQuery }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [selected, setSelected] = useState(query.brands);

  const word = keyword.trim().toLowerCase();
  const shown = word
    ? options.filter((option) => option.brand.toLowerCase().includes(word))
    : options.slice(0, TOP_COUNT);
  const full = selected.length >= MAX_BRANDS;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setSelected(query.brands);
          setKeyword("");
        }
      }}
    >
      <PopoverTrigger render={<Button variant="outline" size="sm" className="border-dashed" />}>
        <PlusIcon data-icon="inline-start" />
        브랜드 추가
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-3 p-4">
        <input
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          aria-label="브랜드 이름 검색"
          placeholder="브랜드 이름 검색"
          className="h-9 w-full rounded-lg border border-input bg-card px-3 text-sm"
        />
        {shown.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            &quot;{keyword.trim()}&quot; 검색 결과가 없어요
          </p>
        ) : (
          <ul className="max-h-72 overflow-y-auto">
            {shown.map(({ brand, productCount }) => {
              const checked = selected.includes(brand);
              return (
                <li key={brand}>
                  <label className="flex cursor-pointer items-center gap-2 py-1.5 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-50">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={full && !checked}
                      onChange={() =>
                        setSelected(
                          checked
                            ? selected.filter((item) => item !== brand)
                            : [...selected, brand],
                        )
                      }
                      className="accent-primary"
                    />
                    <span className="min-w-0 flex-1 truncate">{brand}</span>
                    <span className="text-muted-foreground">상품 {formatNumber(productCount)}개</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {!word && options.length > TOP_COUNT && (
          <p className="text-xs text-muted-foreground">
            많이 팔린 브랜드 {TOP_COUNT}개만 먼저 보여 줘요. 나머지는 검색해요.
          </p>
        )}
        <p role="status" className="text-xs text-destructive empty:hidden">
          {full &&
            `한 번에 ${MAX_BRANDS}개까지 비교할 수 있어요. 다른 브랜드를 고르려면 하나를 빼 주세요.`}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {selected.length} / {MAX_BRANDS}개 선택
          </span>
          <Button
            size="sm"
            disabled={selected.length === 0}
            onClick={() => {
              setOpen(false);
              router.push(compareHref({ ...query, brands: selected }), { scroll: false });
            }}
          >
            비교하기
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
