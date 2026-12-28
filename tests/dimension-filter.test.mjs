import assert from "node:assert/strict";
import test from "node:test";
import { parseShelf, usableSize } from "../lib/dimensions.ts";
import { pack } from "../lib/packing.ts";
import {
  elevations,
  furniture,
  initialLayout,
  moveFurniture,
  openingRect,
  place,
  placements,
  removeFurniture,
  suggest,
  supportingBed,
  validRoom,
  warnings,
} from "../lib/room.ts";

const size = (width, depth, height) => ({ width, depth, height });
const { room } = initialLayout;
const product = (id, name, width_cm, depth_cm, height_cm, quantity = 1) => ({
  id,
  name,
  width_cm,
  depth_cm,
  height_cm,
  quantity,
});
const options = furniture([
  product(1, "침대", 126, 207, 27),
  product(2, "매트리스", 120, 200, 20),
  product(3, "테이블", 100, 60, 74),
  product(4, "의자", 67, 67, 90, 2),
  product(5, "매트", 51, 42, null),
  product(6, "밥솥", 14, null, 14),
]);

test("세 치수가 모두 유효해야 필터를 적용하고 각 축에서 1cm를 뺀다", () => {
  const input = { width: "36", depth: "26", height: "18" };
  assert.deepEqual(usableSize(parseShelf(input)), size(36, 26, 18));
  assert.deepEqual(
    usableSize(parseShelf({ ...input, width: "2.3", gap: "1" })),
    size(1.3, 25, 17),
  );
  for (const width of [
    undefined,
    "",
    "-10",
    "0",
    ["1", "2"],
    "NaN",
    "1.25",
    "2e2",
    "10000",
  ])
    assert.equal(parseShelf({ ...input, width }), undefined);
  assert.equal(parseShelf({ ...input, width: "1", gap: "1" }), undefined);
});

test("수납함을 돌려 남은 폭을 쓰고 실제 수량과 표시 한도를 구분한다", () => {
  assert.equal(pack(size(10, 10, 4), size(6, 4, 2)).capacity, 6);
  assert.equal(pack(size(52.5, 43.4, 15), size(21.7, 17.5, 7.5)).capacity, 12);
  assert.equal(pack(size(5, 5, 1), size(4, 4, 2)).capacity, 0);
  const large = pack(size(100, 100, 100), size(1, 1, 1));
  assert.equal(large.boxes.length, 500);
  assert.equal(large.capacity, 1000000);
});

test("수납함은 공간을 벗어나거나 서로 겹치지 않는다", () => {
  for (let w = 4; w < 24; w++)
    for (let d = 4; d < 24; d++) {
      const { boxes, capacity } = pack(size(w, d, 3), size(6, 4, 1));
      assert.equal(boxes.length, capacity);
      for (const [i, a] of boxes.entries()) {
        assert.ok(
          a.x + a.width <= w && a.y + a.depth <= d && a.z + a.height <= 3,
        );
        for (const b of boxes.slice(0, i))
          assert.ok(
            a.z !== b.z ||
              a.x >= b.x + b.width ||
              b.x >= a.x + a.width ||
              a.y >= b.y + b.depth ||
              b.y >= a.y + a.depth,
          );
      }
    }
});

test("장바구니 수량을 나누고 높이만 모르는 상품은 평면도에 남긴다", () => {
  assert.equal(options.length, 6);
  assert.equal(new Set(options.map((i) => i.key)).size, 6);
  assert.equal(options.at(-1).height, null);
  const items = [];
  for (const item of options) items.push(suggest(room, items, item));
  assert.equal(warnings(room, items).size, 0);
  assert.equal(supportingBed(items[1], items), items[0]);
  assert.equal(
    placements({ room, poses: items }, options.slice(0, 2)).length,
    2,
  );
});

test("회전 후 경계에 맞추고 들어가지 않는 가구를 거른다", () => {
  for (const rotation of [90, 270]) {
    const p = place(room, options[2], { rotation, x: 500, y: -20 });
    assert.deepEqual([p.width, p.depth, p.x, p.y], [60, 100, 240, 0]);
  }
  assert.equal(suggest({ ...room, height: 10 }, [], options[2]), null);
  assert.equal(suggest({ ...room, width: 50 }, [], options[2]), null);
});

test("책상과 의자, 맞닿은 변은 허용하고 문과 금지 구역은 경고한다", () => {
  const chair = suggest(room, [], options[3]);
  const desk = suggest(room, [], options[2]);
  assert.equal(warnings(room, [chair, desk]).size, 0);
  assert.equal(warnings(room, [chair, suggest(room, [], options[0])]).size, 2);
  assert.equal(
    warnings(room, [chair, { ...chair, key: "second", x: 67 }]).size,
    0,
  );
  for (const wall of ["top", "right", "bottom", "left"]) {
    const door = { type: "door", wall, offset: 10, width: 60 };
    const rect = openingRect(room, door);
    assert.equal(
      warnings({ ...room, openings: [door] }, [{ ...chair, ...rect }]).size,
      1,
    );
    assert.equal(
      warnings({ ...room, openings: [{ ...door, type: "window" }] }, [
        { ...chair, ...rect },
      ]).size,
      0,
    );
    assert.ok(!validRoom({ ...room, openings: [{ ...door, offset: 300 }] }));
  }
  assert.equal(
    warnings({ ...room, zones: [{ ...chair, label: "금지" }] }, [chair]).size,
    1,
  );
});

const stackable = furniture([
  product(1, "수납장", 100, 60, 50),
  product(2, "선반", 40, 30, 20),
  product(3, "바구니", 20, 10, 10),
  product(4, "책상", 100, 60, 74),
  product(5, "의자", 40, 40, 80),
  product(6, "깔개", 30, 30, null),
]);
const [cabinet, shelf, basket] = stackable.map((item) => item.key);
const at = (key, x, y, rotation = 0) => ({ key, x, y, rotation });
const levelsOf = (layout) => [
  ...elevations(placements(layout, stackable)).values(),
];
const issuesOf = (layout) =>
  warnings(layout.room, placements(layout, stackable)).size;
const apart = {
  room,
  poses: [at(cabinet, 0, 0), at(shelf, 150, 0), at(basket, 220, 0)],
};
const tower = moveFurniture(
  moveFurniture(apart, stackable, at(shelf, 50, 10)),
  stackable,
  at(basket, 60, 20),
);

test("끌어 옮긴 가구는 바닥 전체가 들어갈 때만 위에 올라가고 여러 단을 쌓는다", () => {
  assert.deepEqual(levelsOf(tower), [0, 50, 70]);
  assert.equal(issuesOf(tower), 0);
  const partial = moveFurniture(apart, stackable, at(shelf, 80, 10));
  assert.deepEqual(levelsOf(partial), [0, 0, 0]);
  assert.equal(issuesOf(partial), 2);
  const inside = { room, poses: [at(cabinet, 0, 0), at(shelf, 0, 0)] };
  assert.equal(issuesOf(inside), 2);
  assert.equal(moveFurniture(inside, stackable, at(shelf, 0, 0)), inside);
});
test("함께 올라가는 가구까지 더해 천장을 넘거나 높이를 모르면 쌓지 않는다", () => {
  const low = { ...apart, room: { ...room, height: 79 } };
  const loaded = moveFurniture(low, stackable, at(basket, 150, 0));
  assert.deepEqual(levelsOf(loaded), [0, 0, 20]);
  const high = moveFurniture(loaded, stackable, at(shelf, 50, 10));
  assert.deepEqual(levelsOf(high), [0, 0, 20]);
  assert.ok(issuesOf(high));
  assert.ok(issuesOf({ ...tower, room: low.room }));
  const rug = { room, poses: [at(cabinet, 0, 0), at("6-0", 200, 0)] };
  const flat = moveFurniture(rug, stackable, at("6-0", 10, 10));
  assert.equal(issuesOf(flat), 2);
});
test("받침을 옮기거나 돌리면 위 가구가 같은 자리를 지키며 따라간다", () => {
  const moved = moveFurniture(tower, stackable, at(cabinet, 100, 100));
  assert.deepEqual(
    moved.poses.map((p) => [p.x, p.y]),
    [
      [100, 100],
      [150, 110],
      [160, 120],
    ],
  );
  assert.deepEqual(levelsOf(moved), [0, 50, 70]);
  let turned = moved;
  for (const [i, spot] of [
    [120, 150, 130, 160],
    [110, 120, 120, 130],
    [110, 110, 120, 120],
    [150, 110, 160, 120],
  ].entries()) {
    turned = moveFurniture(
      turned,
      stackable,
      at(cabinet, 100, 100, ((i + 1) * 90) % 360),
    );
    assert.deepEqual(
      turned.poses.slice(1).flatMap((p) => [p.x, p.y]),
      spot,
    );
    assert.deepEqual(levelsOf(turned), [0, 50, 70]);
    assert.equal(issuesOf(turned), 0);
  }
  assert.deepEqual(turned, moved);
});
test("받침을 빼면 바닥으로 내려오고 돌려서 벗어나면 겹침으로 본다", () => {
  const removed = removeFurniture(tower, cabinet);
  assert.deepEqual(levelsOf(removed), [0, 20]);
  const middle = removeFurniture(tower, shelf);
  assert.deepEqual(levelsOf(middle), [0, 0]);
  assert.equal(issuesOf(middle), 2);
  const edge = moveFurniture(apart, stackable, at(shelf, 0, 30));
  const turned = moveFurniture(edge, stackable, at(shelf, 0, 30, 90));
  assert.deepEqual(levelsOf(turned), [0, 0, 0]);
  assert.equal(issuesOf(turned), 2);
});
test("침대와 책상 의자 규칙은 유지하고 올린 가구도 문과 통로를 막으면 경고한다", () => {
  const pair = { room, poses: [at("4-0", 0, 0), at("5-0", 200, 0)] };
  const under = moveFurniture(pair, stackable, at("5-0", 10, 10));
  assert.deepEqual(levelsOf(under), [0, 0]);
  assert.equal(issuesOf(under), 0);
  const bed = suggest(room, [], options[0]);
  const mattress = suggest(room, [bed], options[1]);
  const sleeping = { room, poses: [bed, mattress] };
  const next = moveFurniture(sleeping, options, { ...bed, x: 50 });
  const placed = placements(next, options);
  assert.deepEqual([...elevations(placed).values()], [0, 27]);
  assert.equal(warnings(room, placed).size, 0);
  const zones = [{ label: "통로", x: 50, y: 10, width: 10, depth: 10 }];
  assert.equal(issuesOf({ ...tower, room: { ...room, zones } }), 2);
  const openings = [{ type: "door", wall: "top", offset: 60, width: 60 }];
  assert.equal(issuesOf({ ...tower, room: { ...room, openings } }), 3);
});
