import assert from "node:assert/strict";
import test from "node:test";
import {
  autoCategory,
  plannerQuery,
  undoAutoCategory,
} from "../lib/planner.ts";

const open = (search, next = "storage") =>
  Object.fromEntries(plannerQuery(search, next));
const close = (search) => Object.fromEntries(plannerQuery(search));

test("카테고리 없이 수납 도구를 열면 storage를 자동으로 걸고 닫으면 해제한다", () => {
  const opened = plannerQuery("q=선반&brand=A&page=3", "storage");
  assert.deepEqual(Object.fromEntries(opened), {
    q: "선반",
    brand: "A",
    planner: "storage",
    category: "storage",
    auto: "",
  });
  assert.equal(autoCategory(Object.fromEntries(opened)), "");
  assert.deepEqual(close(opened), { q: "선반", brand: "A" });
});

test("다른 카테고리를 덮어쓰면 닫을 때 원래 카테고리로 돌아간다", () => {
  const opened = plannerQuery(
    "category=kitchen&page=2&minPrice=1000",
    "storage",
  );
  assert.deepEqual(Object.fromEntries(opened), {
    category: "storage",
    minPrice: "1000",
    planner: "storage",
    auto: "kitchen",
  });
  assert.deepEqual(close(opened), { category: "kitchen", minPrice: "1000" });
});

test("열기 전부터 storage였다면 아무것도 바꾸지 않고 닫아도 유지한다", () => {
  const opened = plannerQuery("category=storage&page=2", "storage");
  assert.deepEqual(Object.fromEntries(opened), {
    category: "storage",
    page: "2",
    planner: "storage",
  });
  assert.equal(autoCategory(Object.fromEntries(opened)), undefined);
  assert.deepEqual(close(opened), { category: "storage", page: "2" });
});

test("열어 둔 채 사용자가 바꾼 카테고리는 닫아도 되돌리지 않는다", () => {
  assert.deepEqual(close("planner=storage&category=lighting&auto=kitchen"), {
    category: "lighting",
  });
  assert.deepEqual(close("planner=storage&auto="), {});
  assert.deepEqual(close("planner=storage&category=storage"), {
    category: "storage",
  });
});

test("수납에서 방 꾸미기로 바꾸면 자동 storage만 걷는다", () => {
  assert.deepEqual(open("planner=storage&category=storage&auto=", "room"), {
    planner: "room",
  });
  assert.deepEqual(
    open("planner=storage&category=storage&auto=kitchen", "room"),
    { category: "kitchen", planner: "room" },
  );
  assert.deepEqual(open("planner=storage&category=storage", "room"), {
    category: "storage",
    planner: "room",
  });
});

test("방 꾸미기에서 수납으로 바꾸면 여는 규칙을 따른다", () => {
  assert.deepEqual(open("planner=room&category=kitchen"), {
    category: "storage",
    planner: "storage",
    auto: "kitchen",
  });
  assert.deepEqual(open("planner=room"), {
    planner: "storage",
    category: "storage",
    auto: "",
  });
});

test("되돌리기는 도구를 연 채 원래 카테고리로 돌린다", () => {
  assert.deepEqual(
    Object.fromEntries(
      undoAutoCategory("planner=storage&category=storage&auto=kitchen&q=a"),
    ),
    { planner: "storage", category: "kitchen", q: "a" },
  );
});

test("이미 연 수납 도구를 다시 열어도 자동 상태를 다시 만들지 않는다", () => {
  assert.deepEqual(open("planner=storage&category=lighting"), {
    planner: "storage",
    category: "lighting",
  });
});
