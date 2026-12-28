import type { Size } from "./dimensions";
import type { StorageBox } from "./storage-layout";

type Row = { columns: number; rows: number; width: number; depth: number };

type Group = Row & { offset: number };
type Pattern = { groups: Group[]; sideways: boolean; levels: number };
const units = (span: number, length: number) =>
  Math.floor(Math.round(span * 10) / Math.round(length * 10));
function rowsAcross(space: Size, item: Size, sideways: boolean) {
  const across = Math.round((sideways ? space.depth : space.width) * 10);
  const along = Math.round((sideways ? space.width : space.depth) * 10);
  const w = Math.round(item.width * 10);
  const d = Math.round(item.depth * 10);
  const columns = Math.floor(across / w);
  const turnedColumns = Math.floor(across / d);
  let count = 0;
  let rows: Row[] = [];
  for (let i = Math.floor(along / d); i >= 0; i--) {
    const turned = Math.floor((along - i * d) / w);
    const total = columns * i + turnedColumns * turned;
    if (total <= count) continue;
    count = total;
    rows = [
      { columns, rows: i, width: item.width, depth: item.depth },
      {
        columns: turnedColumns,
        rows: turned,
        width: item.depth,
        depth: item.width,
      },
    ];
  }
  return { count, rows, sideways };
}

export function pack(space: Size, item: Size) {
  if (
    [item.width, item.height, item.depth].some(
      (v) => !Number.isFinite(v) || v < 0.1,
    ) ||
    item.height > space.height
  )
    return {
      boxes: [],
      capacity: 0,
      levels: 0,
      perLevel: 0,
      pattern: undefined,
    };
  const horizontal = rowsAcross(space, item, false);
  const vertical = rowsAcross(space, item, true);
  const best = horizontal.count >= vertical.count ? horizontal : vertical;
  const levels = units(space.height, item.height);
  let offset = 0;
  const groups = best.rows.map((row) => {
    const group = { ...row, offset };
    offset += row.rows * row.depth;
    return group;
  });
  return renderPattern(
    { groups, levels, sideways: best.sideways },
    item.height,
    levels * best.count,
  );
}

function renderPattern(pattern: Pattern, height: number, capacity: number) {
  const { groups, levels, sideways } = pattern;
  const perLevel = groups.reduce((sum, r) => sum + r.rows * r.columns, 0);
  const boxes = [];
  for (const row of groups) {
    if (!capacity) break;
    const { offset } = row;
    for (let j = 0; j < row.rows && row.columns; j++) {
      for (let i = 0; i < row.columns; i++) {
        const x = i * row.width;
        const y = offset + j * row.depth;
        for (let k = 0; k < levels; k++) {
          if (boxes.length === Math.min(500, capacity))
            return { boxes, capacity, levels, perLevel, pattern };
          const footprint = sideways
            ? { x: y, y: x, width: row.depth, depth: row.width }
            : { x, y, width: row.width, depth: row.depth };
          boxes.push({
            ...footprint,
            z: k * height,
            height,
            color: k % 2 ? "#82aa9b" : "#699589",
          });
        }
      }
    }
  }
  return { boxes, capacity, levels, perLevel, pattern };
}

export type Placement = {
  boxes: StorageBox[];
  pattern?: Pattern;
  extra?: number;
  perLevel?: number;
};

export function packProduct(
  space: Size,
  product: Size & { id: number },
): Placement {
  const packed = pack(space, product);
  return toPlacement(packed, product.id);
}

function toPlacement(
  { boxes, capacity, perLevel, pattern }: ReturnType<typeof pack>,
  productId: number,
): Placement {
  return {
    boxes: boxes.map(({ x, y, z, width, depth, height }) => ({
      x: +x.toFixed(1),
      y: +y.toFixed(1),
      z: +z.toFixed(1),
      width,
      depth,
      height,
      productId,
    })),
    pattern: capacity > boxes.length ? pattern : undefined,
    extra: capacity - boxes.length,
    perLevel,
  };
}

export function cropPacked(layout: Placement, size: Size): Placement {
  const { pattern, boxes, extra = 0 } = layout;
  if (!pattern) throw new Error("자동 배치 정보가 없어요.");
  const { height, productId } = boxes[0];
  const across = pattern.sideways ? size.depth : size.width;
  const along = pattern.sideways ? size.width : size.depth;
  const levels = Math.min(pattern.levels, units(size.height, height));
  let remaining = boxes.length + extra;
  let capacity = 0;
  const groups = pattern.groups.map((group) => {
    const columns = Math.min(group.columns, units(across, group.width));
    const rows = Math.min(
      group.rows,
      units(Math.max(0, along - group.offset), group.depth),
    );
    if (!group.columns) return { ...group, rows: 0 };
    const stride = group.columns * pattern.levels;
    const fullRows = Math.floor(remaining / stride);
    const lastRow = remaining % stride;
    capacity += Math.min(rows, fullRows) * columns * levels;
    if (fullRows < rows) {
      const fullColumns = Math.floor(lastRow / pattern.levels);
      capacity += Math.min(columns, fullColumns) * levels;
      if (fullColumns < columns)
        capacity += Math.min(levels, lastRow % pattern.levels);
    }
    remaining = Math.max(0, remaining - stride * group.rows);
    return { ...group, columns, rows };
  });
  return {
    ...toPlacement(
      renderPattern({ ...pattern, groups, levels }, height, capacity),
      productId,
    ),
    perLevel: undefined,
  };
}
