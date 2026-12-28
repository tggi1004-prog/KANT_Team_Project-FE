import type { ProductCard } from "@/types/product";
import type { Size } from "./dimensions";

export const walls = {
  top: "위",
  right: "오른쪽",
  bottom: "아래",
  left: "왼쪽",
};
export type Opening = {
  type: "door" | "window";
  wall: keyof typeof walls;
  offset: number;
  width: number;
};
export type Rect = { x: number; y: number; width: number; depth: number };
export type Zone = Rect & { label: string };
export type Room = Size & { openings: Opening[]; zones: Zone[] };
export type Pose = {
  key: string;
  x: number;
  y: number;
  rotation: number;
  on?: string;
};
export type Layout = { room: Room; poses: Pose[] };
export type Furniture = Pick<Pose, "key"> &
  Pick<Rect, "width" | "depth"> & {
    height: number | null;
    shape: "desk" | "chair" | "bed" | "mattress" | "box";
    name: string;
  };
export type Placed = Furniture & Pose;
export const initialLayout: Layout = {
  room: { width: 300, depth: 330, height: 230, openings: [], zones: [] },
  poses: [],
};

function shapeOf(name: string): Furniture["shape"] {
  if (name.includes("매트리스")) return "mattress";
  if (name.includes("침대") && !name.includes("받침대")) return "bed";
  if (name.includes("의자")) return "chair";
  if (/책상|테이블/.test(name)) return "desk";
  return "box";
}

export function furniture(
  carts: (ProductCard & { quantity: number })[],
): Furniture[] {
  return carts.flatMap(
    ({ id, name, width_cm, depth_cm, height_cm, quantity }) => {
      if (!width_cm || !depth_cm || width_cm <= 0 || depth_cm <= 0) return [];
      return Array.from({ length: quantity }, (_, i) => ({
        key: id + "-" + i,
        name: quantity > 1 ? name + " (" + (i + 1) + ")" : name,
        width: width_cm,
        depth: depth_cm,
        height: height_cm,
        shape: shapeOf(name),
      }));
    },
  );
}

export function openingRect(room: Size, o: Opening, thickness = o.width): Rect {
  const horizontal = o.wall === "top" || o.wall === "bottom";
  const width = horizontal ? o.width : Math.min(thickness, room.width);
  const depth = horizontal ? Math.min(thickness, room.depth) : o.width;
  return {
    x: horizontal ? o.offset : o.wall === "left" ? 0 : room.width - width,
    y: horizontal ? (o.wall === "top" ? 0 : room.depth - depth) : o.offset,
    width,
    depth,
  };
}

const validLength = (n: number) => Number.isFinite(n) && n > 0 && n <= 9999.9;
const coordinate = (n: number) => Number.isFinite(n) && n >= 0;
const right = (r: Rect) => r.x + r.width;
const bottom = (r: Rect) => r.y + r.depth;
const inside = (r: Rect, s: Size) =>
  coordinate(r.x) &&
  coordinate(r.y) &&
  right(r) <= s.width + 1e-6 &&
  bottom(r) <= s.depth + 1e-6;

export function validRoom(room: Room) {
  return (
    [room.width, room.depth, room.height].every(validLength) &&
    Array.isArray(room.openings) &&
    room.openings.every(
      (o, i) =>
        (o.type === "door" || o.type === "window") &&
        Object.hasOwn(walls, o.wall) &&
        coordinate(o.offset) &&
        validLength(o.width) &&
        inside(openingRect(room, o), room) &&
        availableOn(room, o, i),
    ) &&
    Array.isArray(room.zones) &&
    room.zones.every(
      (z) =>
        typeof z.label === "string" &&
        validLength(z.width) &&
        validLength(z.depth) &&
        inside(z, room),
    )
  );
}

export function place(room: Room, item: Furniture, pose: Pose): Placed | null {
  const { width, depth } =
    pose.rotation % 180 === 0 ? item : { width: item.depth, depth: item.width };
  if (
    width > room.width ||
    depth > room.depth ||
    (item.height ?? 0) > room.height
  )
    return null;
  const clamp = (n: number, max: number) =>
    Math.max(0, Math.min(Math.round(n * 10), Math.round(max * 10))) / 10;
  return {
    ...item,
    width,
    depth,
    rotation: pose.rotation,
    ...(pose.on && { on: pose.on }),
    x: clamp(pose.x, room.width - width),
    y: clamp(pose.y, room.depth - depth),
  };
}

export function placements(layout: Layout, items: Furniture[]) {
  const byKey = new Map(items.map((item) => [item.key, item]));
  return layout.poses.flatMap((p) => {
    const item = byKey.get(p.key);
    const placed = item && place(layout.room, item, p);
    return placed ? [placed] : [];
  });
}

export function poseOf({ x, y, key, rotation, on }: Placed): Pose {
  return { x, y, key, rotation, ...(on && { on }) };
}

function overlaps(a: Rect, b: Rect) {
  return (
    a.x < right(b) - 1e-6 &&
    b.x < right(a) - 1e-6 &&
    a.y < bottom(b) - 1e-6 &&
    b.y < bottom(a) - 1e-6
  );
}

export function supportingBed(item: Placed, items: Placed[]) {
  if (item.shape !== "mattress") return;
  return items.find(
    (b) =>
      b.shape === "bed" &&
      item.x >= b.x &&
      item.y >= b.y &&
      right(item) <= right(b) &&
      bottom(item) <= bottom(b),
  );
}

const tucked = (a: Furniture, b: Furniture) =>
  (a.shape === "desk" && b.shape === "chair") ||
  (a.shape === "chair" && b.shape === "desk");

// 좌표를 0.1cm로 반올림하므로 그만큼 벗어난 것은 받침 안에 있는 것으로 본다.
const within = (top: Rect, base: Rect, slack = 0.1 + 1e-6) =>
  top.x >= base.x - slack &&
  top.y >= base.y - slack &&
  right(top) <= right(base) + slack &&
  bottom(top) <= bottom(base) + slack;

function supports(items: Placed[]) {
  const byKey = new Map(items.map((item) => [item.key, item]));
  const bases = new Map<string, Placed>();
  function link(item: Placed, base?: Placed) {
    for (let b = base; b; b = bases.get(b.key)) if (b.key === item.key) return;
    if (base) bases.set(item.key, base);
  }
  for (const item of items) {
    const base = item.on ? byKey.get(item.on) : undefined;
    if (base?.height && within(item, base)) link(item, base);
  }
  for (const item of items)
    if (!bases.has(item.key)) link(item, supportingBed(item, items));
  return bases;
}

export function elevations(items: Placed[], bases = supports(items)) {
  const level = (item: Placed): number => {
    const base = bases.get(item.key);
    return base ? level(base) + (base.height ?? 0) : 0;
  };
  return new Map(items.map((item) => [item.key, level(item)]));
}

export function moveFurniture(
  layout: Layout,
  options: Furniture[],
  to: Pose,
): Layout | undefined {
  const { room } = layout;
  const items = placements(layout, options);
  const item = items.find((i) => i.key === to.key);
  const option = options.find((i) => i.key === to.key);
  const placed = item && option && place(room, option, to);
  if (!placed) return;
  if (
    placed.x === item.x &&
    placed.y === item.y &&
    placed.rotation === item.rotation
  )
    return layout;

  const bases = supports(items);
  const levels = elevations(items, bases);
  const top = (i: Placed) => levels.get(i.key)! + (i.height || Infinity);
  const riders = items.filter((i) => {
    let base = bases.get(i.key);
    while (base && base !== item) base = bases.get(base.key);
    return !!base;
  });
  const turns = ((placed.rotation - item.rotation + 360) % 360) / 90;
  const rise = Math.max(...[item, ...riders].map(top)) - levels.get(item.key)!;
  const [support] = items
    .filter(
      (i) =>
        i !== item &&
        !riders.includes(i) &&
        i.height &&
        within(placed, i) &&
        !tucked(i, item) &&
        !supportingBed(i, [placed]) &&
        (!turns || i === bases.get(item.key)),
    )
    .sort((a, b) => top(b) - top(a));
  const on =
    support && top(support) + rise <= room.height + 1e-6
      ? support.key
      : undefined;

  const moved = new Map([[item.key, poseOf({ ...placed, on })]]);
  for (const rider of riders) {
    let x = rider.x - item.x;
    let y = rider.y - item.y;
    let { width, depth } = rider;
    let span = item.depth;
    for (let i = 0; i < turns; i++) {
      [x, y] = [span - y - depth, x];
      [width, depth] = [depth, width];
      span = span === item.depth ? item.width : item.depth;
    }
    moved.set(rider.key, {
      key: rider.key,
      x: Math.round((placed.x + x) * 10) / 10,
      y: Math.round((placed.y + y) * 10) / 10,
      rotation: (rider.rotation + turns * 90) % 360,
      on: bases.get(rider.key)!.key,
    });
  }
  return { room, poses: layout.poses.map((p) => moved.get(p.key) ?? p) };
}

export function removeFurniture({ room, poses }: Layout, key: string): Layout {
  return {
    room,
    poses: poses
      .filter((p) => p.key !== key)
      .map((p) => (p.on === key ? { ...p, on: undefined } : p)),
  };
}

export function warnings(room: Room, items: Placed[]) {
  const issues = new Map<string, string>();
  const bases = supports(items);
  const levels = elevations(items, bases);
  const below = (a: Placed, b: Placed) =>
    levels.get(a.key)! + (a.height || Infinity) <= levels.get(b.key)! + 1e-6;
  for (const item of items) {
    const bed = supportingBed(item, items);
    if (
      bases.has(item.key) &&
      levels.get(item.key)! + (item.height ?? 0) > room.height + 1e-6
    )
      issues.set(item.key, "쌓은 높이가 방보다 높아요");
    if (bed && (bed.height ?? 0) + (item.height ?? 0) > room.height)
      issues.set(item.key, "침대와 합친 높이가 방보다 높아요");
    for (const other of items) {
      if (item === other || !overlaps(item, other)) continue;
      if (other === bed || item === supportingBed(other, items)) continue;
      if (tucked(item, other) || below(item, other) || below(other, item))
        continue;
      issues.set(item.key, "다른 상품과 겹쳐요");
    }
    for (const z of room.zones)
      if (overlaps(item, z)) issues.set(item.key, z.label + " 구역과 겹쳐요");
    for (const o of room.openings)
      if (o.type === "door" && overlaps(item, openingRect(room, o)))
        issues.set(item.key, "문이 열리는 공간을 막아요");
  }
  return issues;
}

export function suggest(room: Room, items: Placed[], item: Furniture) {
  const start = { key: item.key, x: 0, y: 0, rotation: 0 };
  const obstacles = [
    ...items,
    ...room.zones,
    ...room.openings
      .filter((o) => o.type === "door")
      .map((o) => openingRect(room, o)),
  ];
  if (item.shape === "mattress") {
    for (const bed of items.filter((i) => i.shape === "bed")) {
      const mattress = place(room, item, {
        ...start,
        x: bed.x,
        y: bed.y,
        rotation: bed.rotation,
      });
      if (
        mattress &&
        supportingBed(mattress, [bed]) &&
        !warnings(room, [...items, mattress]).has(item.key)
      )
        return mattress;
    }
  }
  let first = null;
  for (const rotation of [0, 90]) {
    const candidate = place(room, item, { ...start, rotation });
    if (!candidate) continue;
    first ??= candidate;
    for (const y of [0, ...obstacles.map(bottom)]) {
      for (const x of [0, ...obstacles.map(right)]) {
        const rect = {
          ...candidate,
          x: Math.round(x * 10) / 10,
          y: Math.round(y * 10) / 10,
        };
        if (inside(rect, room) && !obstacles.some((o) => overlaps(o, rect)))
          return rect;
      }
    }
  }
  return first;
}

type Wall = Opening["wall"];
const horizontal = (wall: Wall) => wall === "top" || wall === "bottom";
const clamp = (n: number, max: number) =>
  Math.max(0, Math.min(Math.round(max * 10), Math.round(n * 10))) / 10;
function floorObstacles(room: Room, skipZone = -1, skipOpening = -1) {
  return [
    ...room.zones.filter((_, i) => i !== skipZone),
    ...room.openings
      .filter((o, i) => i !== skipOpening && o.type === "door")
      .map((o) => openingRect(room, o)),
  ];
}
function availableOn(
  room: Room,
  opening: Opening,
  skip = -1,
  items: Rect[] = [],
) {
  const strip = openingRect(room, opening, 6);
  if (
    !validLength(opening.width) ||
    !inside(strip, room) ||
    room.openings.some(
      (o, i) => i !== skip && overlaps(strip, openingRect(room, o, 6)),
    )
  )
    return false;
  if (opening.type === "window") return true;
  const clearance = openingRect(room, opening);
  return ![...floorObstacles(room, -1, skip), ...items].some((other) =>
    overlaps(clearance, other),
  );
}
export function newOpening(
  room: Room,
  type: Opening["type"],
  width: number,
  items: Rect[] = [],
) {
  if (!validLength(width)) return;
  const taken = room.openings.map((o) => openingRect(room, o, 6));
  if (type === "door") taken.push(...floorObstacles(room), ...items);
  for (const wall of Object.keys(walls) as Wall[]) {
    const ends = taken
      .map(horizontal(wall) ? right : bottom)
      .sort((a, b) => a - b);
    for (const edge of [0, ...ends]) {
      const opening = { type, wall, width, offset: +edge.toFixed(1) };
      if (availableOn(room, opening, -1, items)) return opening;
    }
  }
}

export function newZone(
  room: Room,
  label: string,
  width: number,
  depth: number,
  items: Rect[] = [],
) {
  if (!validLength(width) || !validLength(depth)) return;
  const taken = [...floorObstacles(room), ...items];
  for (const y of [0, ...taken.map(bottom)])
    for (const x of [0, ...taken.map(right)]) {
      const zone = { x, y, width, depth, label };
      if (inside(zone, room) && !taken.some((other) => overlaps(zone, other)))
        return zone;
    }
}

export function moveStructure(
  room: Room,
  key: string,
  x: number,
  y: number,
): Room | undefined {
  const [type, id] = key.split(":");
  const index = Number(id);
  if (type === "zone") {
    const z = room.zones[index];
    const next = {
      ...z,
      x: clamp(x - z.width / 2, room.width - z.width),
      y: clamp(y - z.depth / 2, room.depth - z.depth),
    };
    if (floorObstacles(room, index).some((other) => overlaps(other, next)))
      return;
    return {
      ...room,
      zones: room.zones.map((zone, i) => (i === index ? next : zone)),
    };
  }
  const o = room.openings[index];
  const distance = {
    top: Math.abs(y),
    right: Math.abs(room.width - x),
    bottom: Math.abs(room.depth - y),
    left: Math.abs(x),
  };
  const wall = (Object.keys(distance) as Wall[]).sort(
    (a, b) => distance[a] - distance[b],
  )[0];
  const offset = clamp(
    (horizontal(wall) ? x : y) - o.width / 2,
    (horizontal(wall) ? room.width : room.depth) - o.width,
  );
  const next = { ...o, wall, offset };
  if (!availableOn(room, next, index)) return;
  return {
    ...room,
    openings: room.openings.map((opening, i) => (i === index ? next : opening)),
  };
}
