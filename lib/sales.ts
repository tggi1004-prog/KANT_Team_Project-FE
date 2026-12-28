type Params = Record<string, string | string[] | undefined>;
export const PRICE_LIMIT = 2147483647;

export function salesFilters(params: Params) {
  const raw = params.brand ?? [];
  const brand = [
    ...new Set(
      (Array.isArray(raw) ? raw : [raw])
        .map((v) => v.trim())
        .filter((v) => v && v.length <= 100),
    ),
  ].slice(0, 50);
  function price(value: Params[string]) {
    if (
      typeof value === "string" &&
      /^\d{1,10}$/.test(value) &&
      Number(value) <= PRICE_LIMIT
    )
      return Number(value);
  }
  const minPrice = price(params.minPrice);
  const maxPrice = price(params.maxPrice);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
    return { brand, minPrice: undefined, maxPrice: undefined, invalid: true };
  return { brand, minPrice, maxPrice, invalid: false };
}
