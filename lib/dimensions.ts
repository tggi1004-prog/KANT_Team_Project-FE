export const axes = ["width", "depth", "height"] as const;
export type Size = Record<(typeof axes)[number], number>;
export type Shelf = Size & { gap?: 1 };

export function parseShelf(
  params: Record<string, string | string[] | undefined>,
): Shelf | undefined {
  const [width, depth, height] = axes.map((axis) => {
    const value = params[axis];
    if (typeof value !== "string" || !/^\d{1,4}(\.\d)?$/.test(value)) return 0;
    return Number(value);
  });
  const gap = params.gap === "1" ? 1 : undefined;
  if (Math.min(width, depth, height) <= (gap ?? 0)) return;
  return { width, depth, height, gap };
}

export function usableSize({ width, depth, height, gap }: Shelf): Size {
  const margin = gap ?? 0;
  return {
    width: (width * 10 - margin * 10) / 10,
    depth: (depth * 10 - margin * 10) / 10,
    height: (height * 10 - margin * 10) / 10,
  };
}

type ProductSize = {
  width_cm: number | null;
  depth_cm: number | null;
  height_cm: number | null;
};
export function sizeIssue(size: Size, product: ProductSize, planOnly = false) {
  const { width_cm: width, depth_cm: depth, height_cm: height } = product;
  if (!width || !depth || Math.min(width, depth) <= 0) return "크기 정보 없음";
  if (!planOnly && (!height || height <= 0)) return "높이 정보 없음";
  if ((height ?? 0) > size.height) return "높이 초과";
  if (Math.min(width, depth) > size.width) return "가로 초과";
  if (Math.min(width, depth) > size.depth) return "깊이 초과";
  return Math.max(width, depth) > Math.max(size.width, size.depth)
    ? "가로·깊이 초과"
    : "";
}

export function plannerProducts<T extends ProductSize>(
  size: Size,
  products: T[],
  tab: "find" | "cart" | "liked",
) {
  return tab === "find"
    ? products.filter((p) => !sizeIssue(size, p))
    : products;
}
