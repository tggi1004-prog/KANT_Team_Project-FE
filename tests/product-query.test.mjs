import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { plannerProducts, usableSize, sizeIssue } from "../lib/dimensions.ts";
import { salesFilters } from "../lib/sales.ts";

const db = new DatabaseSync(":memory:");
const known = (values) => values.filter((v) => v !== null);
db.function("least", { varargs: true }, (...v) => Math.min(...known(v)));
db.function("greatest", { varargs: true }, (...v) => Math.max(...known(v)));
db.exec(`ATTACH DATABASE ':memory:' AS public;
CREATE TABLE public.likes (product_id INTEGER);
CREATE TABLE products (
  id INTEGER, store, brand, name, category, price, stock, width_cm, depth_cm,
  height_cm, rating, review_count, tags, image_url, created_at,
  sale_status DEFAULT 'on_sale')`);

globalThis.testPool = {
  async query(sql, values) {
    const params = Object.fromEntries(values.map((v, i) => [`$${i + 1}`, v]));
    return { rows: db.prepare(sql.replaceAll("::int", "")).all(params) };
  },
};
const stubs = {
  "server-only": "",
  "@/lib/db": "export const pool = globalThis.testPool;",
};
registerHooks({
  resolve(specifier, context, next) {
    if (specifier in stubs)
      return {
        url: "data:text/javascript," + encodeURIComponent(stubs[specifier]),
        shortCircuit: true,
      };
    if (specifier.startsWith("@/"))
      return next(
        new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href,
        context,
      );
    return next(specifier, context);
  },
});
const { getProducts, storageProducts } = await import("../lib/products.ts");

const insert = db.prepare(
  "INSERT INTO products (id, width_cm, depth_cm, height_cm) VALUES (?, ?, ?, ?)",
);
for (const row of [
  [1, 50, 30, 10],
  [2, 30, 50, 10],
  [3, 50, 36, 10],
  [4, 56, 30, 10],
  [5, 30, 10, 50],
  [6, 35, 55, 20],
  [7, 54, 34, 19],
  [8, null, 30, 10],
  [9, 30, null, 10],
  [10, 30, 50, null],
  [11, 0, 30, 10],
])
  insert.run(...row);

async function matches(shelf) {
  const { items, total } = await getProducts({ shelf });
  assert.equal(total, items.length);
  const ids = (rows) => rows.map((p) => p.id).sort((a, b) => a - b);
  assert.deepEqual(ids(await storageProducts({ shelf })), ids(items));
  const catalog = await storageProducts({});
  assert.deepEqual(
    ids(plannerProducts(usableSize(shelf), catalog, "find")),
    ids(items),
  );
  for (const tab of ["cart", "liked"])
    assert.deepEqual(plannerProducts(usableSize(shelf), catalog, tab), catalog);
  return ids(items);
}

test("가로와 깊이는 돌려서 비교하고 높이와 치수 없는 상품은 거른다", async () => {
  const shelf = { width: 35, depth: 55, height: 20 };
  assert.deepEqual(await matches(shelf), [1, 2, 6, 7]);
  assert.deepEqual(
    await matches({ ...shelf, width: 55, depth: 35 }),
    [1, 2, 6, 7],
  );
});

test("1cm 여유는 돌린 상품에도 적용한다", async () => {
  const shelf = { width: 35, depth: 55, height: 20, gap: 1 };
  assert.deepEqual(await matches(shelf), [1, 2, 7]);
  assert.deepEqual(await matches({ ...shelf, width: 30.9 }), []);
});

test("가격은 int4 최댓값까지만 받는다", () => {
  for (const key of ["minPrice", "maxPrice"]) {
    assert.equal(salesFilters({ [key]: "2147483647" })[key], 2147483647);
    for (const value of ["2147483648", "9999999999", "10000000000"])
      assert.equal(salesFilters({ [key]: value })[key], undefined);
  }
});

test("개인 목록은 작은 공간에서도 모두 표시하고 맞지 않는 이유를 구분한다", async () => {
  const products = await storageProducts({});
  const size = { width: 25, depth: 60, height: 20 };
  const byId = (id) => products.find((p) => p.id === id);
  assert.equal(sizeIssue(size, byId(1)), "가로 초과");
  assert.equal(sizeIssue(size, byId(5)), "높이 초과");
  assert.equal(sizeIssue(size, byId(8)), "크기 정보 없음");
  assert.equal(sizeIssue(size, byId(10)), "높이 정보 없음");
  for (const tab of ["cart", "liked"])
    assert.equal(plannerProducts(size, products, tab).length, 11);
});
