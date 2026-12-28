import test from "node:test";
import assert from "node:assert/strict";
import { mergeCart } from "../lib/cart-merge.ts";
import { salesFilters } from "../lib/sales.ts";
import {
  initialLayout,
  newOpening,
  newZone,
  moveStructure,
  validRoom,
} from "../lib/room.ts";
import {
  fill,
  fit,
  gaps,
  moveBox,
  removeOneIndex,
  arrangeMixed,
  settleBoxes,
  stackBox,
  resizeBoxes,
  violation,
  limit,
  volume,
} from "../lib/storage-layout.ts";
import { pack, packProduct, cropPacked } from "../lib/packing.ts";
const space = { width: 80, depth: 52, height: 54 };
const a = { id: 1, width: 30, depth: 40, height: 20, stock: 10 };
const b = { id: 2, width: 18, depth: 35, height: 36, stock: 3 };
const two = fill(space, [], a, 2);
const mixed = fill(space, two, b, 1);

test("다중 브랜드 중복 제거, 0원 및 한쪽 경계, 역전과 잘못된 숫자", () => {
  const result = salesFilters({ brand: [" A ", "B", "A", ""], minPrice: "0" });
  assert.deepEqual(result.brand, ["A", "B"]);
  assert.equal(result.minPrice, 0);
  assert.equal(result.maxPrice, undefined);
  assert.equal(salesFilters({ minPrice: "1", maxPrice: "1" }).invalid, false);
  assert.equal(salesFilters({ minPrice: "2", maxPrice: "1" }).invalid, true);
  for (const minPrice of ["-1", "1.5", "1e9", "2 or 1=1", ["2"]])
    assert.equal(salesFilters({ minPrice }).minPrice, undefined);
});
test("직접 놓은 A 2개 B 1개를 보존하고 빈 공간만 채운다", () => {
  assert.deepEqual(
    mixed.map((o) => o.productId),
    [1, 1, 2],
  );
  const more = fill(space, mixed, a, limit);
  assert.deepEqual(more.slice(0, 3), mixed);
  assert.ok(more.length > 3);
  assert.equal(violation(space, more), "");
  assert.ok(more.reduce((n, o) => n + volume(o), 0) <= volume(space));
});
test("추천이 회전과 높이를 확인하고 남은 위치에 맞는다", () => {
  const region = { x: 10, y: 0, z: 0, width: 40, depth: 30, height: 20 };
  assert.equal(fit(region, a).depth, 30);
  assert.equal(fit({ ...region, height: 19 }, a), undefined);
  for (const g of gaps(space, mixed))
    for (const p of [a, b]) {
      const box = fit(g, p);
      if (box) assert.equal(violation(space, [...mixed, box]), "");
    }
});
test("스냅, 지지, 겹침, 높이, 공간 경계를 함께 확인한다", () => {
  const box = two[0];
  const stacked = { ...box, z: 20 };
  assert.equal(violation(space, [box, stacked]), "");
  for (const invalid of [
    [stacked],
    [box, { ...stacked, x: 1 }],
    [box, { ...box }],
    [{ ...box, x: -1 }],
    [{ ...box, height: 55 }],
  ])
    assert.ok(violation(space, invalid));
  assert.equal(moveBox(space, [], box, 1, 0).x, 0);
  assert.equal(moveBox(space, [box], box, 31, 0).x, 30);
});
const cube = { ...two[0], width: 10, depth: 10, height: 10 };
test("이동한 상자는 바닥 또는 아래에서 가장 높은 받침에 안착한다", () => {
  const lifted = { ...cube, z: 30 };
  const moved = moveBox(space, [cube], lifted, 15, 0);
  const floor = settleBoxes(space, [cube, moved]);
  assert.equal(floor.error, "");
  assert.deepEqual(floor.boxes[1], { ...moved, x: 15, z: 0 });
  const shelf = settleBoxes(space, [lifted, { ...cube, height: 12.3 }]);
  assert.equal(shelf.error, "");
  assert.equal(shelf.boxes[0].z, 12.3);
});
test("받침을 빼거나 옮기면 입력 순서와 관계없이 위 상자가 함께 내려오고 원본은 남는다", () => {
  const stack = [{ ...cube, z: 20 }, cube, { ...cube, z: 10 }];
  const removed = settleBoxes(space, [stack[0], stack[2]]);
  assert.equal(removed.error, "");
  assert.deepEqual(
    removed.boxes.map((b) => b.z),
    [10, 0],
  );
  const shifted = settleBoxes(space, [stack[0], { ...cube, x: 20 }, stack[2]]);
  assert.equal(shifted.error, "");
  assert.deepEqual(
    shifted.boxes.map((b) => b.z),
    [10, 0, 0],
  );
  assert.deepEqual(
    stack.map((b) => b.z),
    [20, 0, 10],
  );
  assert.equal(violation(space, stack), "");
});
test("같은 높이의 받침 여러 개는 허용하고 일부만 걸치면 더 아래로 통과하지 않는다", () => {
  const bridge = { ...cube, width: 20, z: 30 };
  const supported = settleBoxes(space, [cube, { ...cube, x: 10 }, bridge]);
  assert.equal(supported.error, "");
  assert.equal(supported.boxes[2].z, 10);
  const partial = settleBoxes(space, [
    cube,
    { ...cube, x: 10, height: 5 },
    bridge,
  ]);
  assert.ok(partial.error);
  assert.equal(partial.boxes[2].z, 10);
});
test("이동 위치가 다른 상자와 겹치면 그 아래 빈 자리로 빠져나갈 수 없다", () => {
  const overhead = { ...cube, width: 20, z: 10 };
  const collision = { ...cube, x: 10, z: 5 };
  const result = settleBoxes(space, [cube, overhead, collision]);
  assert.match(result.error, /겹쳐/);
  assert.equal(result.boxes[2].z, 5);
});
test("과대 수량 표시와 직접 배치 제한", () => {
  const tiny = { ...a, width: 1, depth: 1, height: 1 };
  assert.equal(pack(space, tiny).boxes.length, 500);
  assert.equal(fill(space, [], tiny, 99999).length, 120);
});
test("구매 수량 중 이미 담긴 수량은 제외하며 실패 시 원본을 유지한다", () => {
  const before = [{ ...a, quantity: 1, selected: false }];
  const lines = [
    { product: a, quantity: 2 },
    { product: b, quantity: 1 },
  ];
  const result = mergeCart(before, lines, "ensure").items;
  assert.deepEqual(
    result.map((p) => p.quantity),
    [2, 1],
  );
  assert.equal(result[0].selected, false);
  assert.deepEqual(mergeCart(result, lines, "ensure").items, result);
  assert.equal(mergeCart(before, lines).items[0].quantity, 3);
  assert.ok(mergeCart(before, [...lines, { product: b, quantity: 4 }]).error);
  assert.equal(before[0].quantity, 1);
});
test("80cm 창문 자동 추가, 다른 벽 이동, 겹침 거부, 자리 부족", () => {
  const room = initialLayout.room;
  const window = newOpening(room, "window", 80);
  assert.equal(window.offset, 0);
  const first = { ...room, openings: [window] };
  const second = {
    ...first,
    openings: [window, newOpening(first, "door", 80)],
  };
  assert.equal(second.openings[1].offset, 80);
  assert.equal(moveStructure(second, "opening:0", 115, 0), undefined);
  const moved = moveStructure(second, "opening:0", 300, 315);
  assert.equal(moved.openings[0].wall, "right");
  assert.equal(moved.openings[0].offset, 250);
  assert.ok(validRoom(moved));
  assert.equal(newOpening(room, "door", 400), undefined);
});
test("금지 구역은 좌표 없이 생성하고 이동 시 경계와 중복을 확인한다", () => {
  const room = initialLayout.room;
  const first = { ...room, zones: [newZone(room, "통로", 50, 50)] };
  const second = {
    ...room,
    zones: [...first.zones, newZone(first, "금지", 50, 50)],
  };
  assert.equal(moveStructure(second, "zone:0", 75, 25), undefined);
  const moved = moveStructure(second, "zone:0", 400, 400);
  assert.deepEqual([moved.zones[0].x, moved.zones[0].y], [250, 280]);
  assert.equal(newZone(room, "초과", 301, 20), undefined);
});

test("정밀도가 부족한 치수와 높이가 초과된 상품은 자동으로 채우지 않는다", () => {
  for (const size of [
    { ...a, width: 0 },
    { ...a, depth: 0.01 },
    { ...a, height: 55 },
  ]) {
    assert.equal(pack(space, size).capacity, 0);
  }
});
test("자동 채운 좌표로 바로 배치하고 표시 개수 너머 수량도 계산한다", () => {
  const { boxes, perLevel } = packProduct(space, a);
  assert.equal(boxes.length, pack(space, a).capacity);
  assert.equal(violation(space, boxes), "");
  assert.ok(perLevel > 0);
  const large = packProduct(space, { ...a, width: 1, depth: 1, height: 1 });
  assert.equal(large.boxes.length + large.extra, volume(space));
});
test("수량을 바꿀 때 직접 옮긴 상자를 남기고 다른 상자를 먼저 뺀다", () => {
  const moved = { ...cube, x: 40, y: 20, positioned: true };
  const next = fill(
    space,
    [moved],
    { ...a, width: 10, depth: 10, height: 10 },
    1,
  );
  assert.deepEqual(next[0], moved);
  assert.equal(removeOneIndex(next, a.id), 1);
  assert.equal(removeOneIndex([next[1], moved], a.id), 0);
  assert.equal(
    removeOneIndex([cube, { ...cube, z: 10, positioned: true }], a.id),
    1,
  );
});
test("여러 상품을 다시 정렬해도 상품별 수량은 바뀌지 않는다", () => {
  const catalog = new Map([
    [a.id, a],
    [b.id, b],
  ]);
  const next = arrangeMixed(space, [...mixed].reverse(), catalog);
  assert.equal(violation(space, next), "");
  assert.deepEqual(next.map((box) => box.productId).sort(), [1, 1, 2]);
  assert.equal(arrangeMixed(cube, mixed, catalog), undefined);
});

test("치수를 줄이면 경계 안의 위치를 유지하고 받침이 사라진 상자만 내린다", () => {
  const base = { ...cube, width: 30 };
  const top = { ...cube, x: 5, z: base.height };
  const kept = resizeBoxes({ ...space, width: 20 }, [base, top]);
  assert.deepEqual(kept, [{ ...top, z: 0 }]);
  assert.deepEqual(resizeBoxes(space, kept), kept);
});
test("500개를 넘어도 수량을 뺀 뒤 치수를 바꿀 때 남은 배치만 센다", () => {
  const packed = packProduct(
    { width: 10, depth: 10, height: 10 },
    { ...a, width: 1, depth: 1, height: 1 },
  );
  packed.extra -= 3;
  const cropped = cropPacked(packed, { width: 10, depth: 10, height: 9 });
  assert.equal(cropped.boxes.length + cropped.extra, 898);
  const wider = cropPacked(cropped, { width: 15, depth: 10, height: 10 });
  assert.equal(wider.boxes.length + wider.extra, 898);
  const narrow = cropPacked(wider, { width: 1, depth: 10, height: 9 });
  assert.equal(narrow.boxes.length, 90);
  assert.equal(violation({ width: 1, depth: 10, height: 9 }, narrow.boxes), "");
});

test("문을 추가하거나 옮길 때 같은 벽과 모서리의 열리는 공간을 비운다", () => {
  const room = { ...initialLayout.room, width: 160, depth: 160, openings: [] };
  for (let i = 0; i < 4; i++) {
    const door = newOpening(room, "door", 80);
    assert.ok(door);
    room.openings.push(door);
    assert.ok(validRoom(room));
  }
  assert.deepEqual(
    room.openings.map((o) => [o.wall, o.offset]),
    [
      ["top", 0],
      ["top", 80],
      ["right", 80],
      ["bottom", 0],
    ],
  );
  assert.equal(newOpening(room, "door", 80), undefined);
  assert.equal(moveStructure(room, "opening:2", 160, 40), undefined);
  assert.equal(validRoom({ ...room, depth: 150 }), false);
});
test("통로와 문을 새로 놓을 때 가구와 다른 구조가 있는 자리를 피한다", () => {
  const room = initialLayout.room;
  const items = [{ x: 0, y: 0, width: 95, depth: 50 }];
  const door = newOpening(room, "door", 70, items);
  assert.equal(door.offset, 95);
  const next = { ...room, openings: [door] };
  const zone = newZone(next, "통로", 50, 50, items);
  assert.equal(zone.x, 165);
  assert.equal(
    moveStructure({ ...next, zones: [zone] }, "zone:0", 120, 25),
    undefined,
  );
});

test("세 번째 수납함을 누르면 옆 수납함까지 걸쳐 채반 용기 바닥 전체를 받친다", () => {
  const row = [0, 14, 28].map((x) => ({
    ...cube,
    x,
    width: 14,
    depth: 32,
    height: 14,
  }));
  const tray = { ...cube, productId: 2, x: 42, width: 20, depth: 14.5 };
  const { boxes, error } = stackBox(space, [...row, tray], 3, 2);
  assert.equal(error, "");
  assert.deepEqual(boxes[3], { ...tray, x: 22, z: 14, positioned: true });
  assert.equal(violation(space, boxes), "");
  assert.ok(stackBox(space, [row[0], row[2], tray], 2, 1).error);
});
test("돌려야 맞는 상자를 쌓고, 높이 초과나 위가 막힌 자리는 거절한다", () => {
  const base = { ...cube, depth: 20 };
  const wide = { ...cube, x: 30, width: 20 };
  const result = stackBox(space, [wide, base], 0, 1);
  assert.equal(result.error, "");
  assert.equal(result.boxes[0].width, 10);
  assert.equal(result.boxes[0].depth, 20);
  assert.equal(violation(space, result.boxes), "");
  assert.match(
    stackBox({ ...space, height: 15 }, [wide, base], 0, 1).error,
    /높이/,
  );
  const full = [base, { ...base, z: 10 }, wide];
  const failed = stackBox(space, full, 2, 0);
  assert.match(failed.error, /다른 상자/);
  assert.equal(failed.boxes, full);
});
