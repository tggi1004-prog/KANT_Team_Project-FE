import BhButton from "@/components/ui/common/BhButton";
import { useState } from "react";
import { PRICE_LIMIT, salesFilters } from "@/lib/sales";
import type { ProductFilters } from "../filters";

export function BrandFilter({
  brands,
  selected,
  apply,
}: {
  brands: string[];
  selected: string[];
  apply: (next: string[]) => void;
}) {
  return (
    <form
      aria-label="브랜드 선택"
      onSubmit={(e) => {
        e.preventDefault();
        apply(new FormData(e.currentTarget).getAll("brand").map(String));
      }}
    >
      {!brands.length && <p className="p-3">선택할 브랜드가 없어요.</p>}
      <div className="grid max-h-56 grid-cols-2 gap-1 overflow-y-auto">
        {brands.map((b) => (
          <label
            key={b}
            className="flex min-h-11 sm:min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-muted has-checked:bg-primary/10 has-checked:font-semibold has-checked:text-primary"
          >
            <input
              type="checkbox"
              className="size-4 cursor-pointer shrink-0 accent-primary"
              name="brand"
              value={b}
              defaultChecked={selected.includes(b)}
            />
            <span className="break-all">{b}</span>
          </label>
        ))}
      </div>
      <div className="mt-2 flex justify-end border-t px-1 pt-2">
        <BhButton
          type="submit"
          className="min-h-11 cursor-pointer px-5! font-bold! sm:min-h-10"
        >
          적용
        </BhButton>
      </div>
    </form>
  );
}

type Prices = Pick<ProductFilters, "minPrice" | "maxPrice">;
export function PriceFilter({
  applied,
  apply,
}: {
  applied: ProductFilters;
  apply: (prices: Prices) => void;
}) {
  const [error, setError] = useState(
    applied.invalid ? "최저 가격을 최고 가격 이하로 입력해 주세요." : "",
  );
  return (
    <form
      aria-label="가격 범위"
      className="space-y-3 p-2"
      onChange={() => setError("")}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const raw = {
          minPrice: String(data.get("minPrice")),
          maxPrice: String(data.get("maxPrice")),
        };
        const { minPrice, maxPrice, invalid } = salesFilters(raw);
        if (invalid) {
          setError("최저 가격을 최고 가격 이하로 입력해 주세요.");
          return;
        }
        if (
          (raw.minPrice && minPrice === undefined) ||
          (raw.maxPrice && maxPrice === undefined)
        ) {
          setError(
            `가격은 ${PRICE_LIMIT.toLocaleString("ko-KR")} 이하의 숫자로 입력해 주세요.`,
          );
          return;
        }
        apply({ minPrice, maxPrice });
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        {(["minPrice", "maxPrice"] as const).map((key) => (
          <label
            className="min-w-0 text-xs font-medium text-muted-foreground"
            key={key}
          >
            {key === "minPrice" ? "최저 가격 (원)" : "최고 가격 (원)"}
            <input
              className="mt-1 block h-11 w-full rounded-lg border bg-white/60 px-2 text-base font-medium text-foreground sm:text-sm"
              name={key}
              type="number"
              inputMode="numeric"
              min="0"
              max={PRICE_LIMIT}
              step="1"
              defaultValue={applied[key]}
              placeholder="제한 없음"
            />
          </label>
        ))}
      </div>
      {error && (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <BhButton
          type="submit"
          className="min-h-11 cursor-pointer px-5! font-bold! sm:min-h-10"
        >
          적용
        </BhButton>
      </div>
    </form>
  );
}
