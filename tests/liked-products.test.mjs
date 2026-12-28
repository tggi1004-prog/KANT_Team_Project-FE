import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const db = new DatabaseSync(":memory:");
db.exec(`ATTACH DATABASE ':memory:' AS public;
CREATE TABLE public.likes (user_id TEXT, product_id INTEGER, created_at TEXT);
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
      return next(new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href, context);
    return next(specifier, context);
  },
});
const { listLikedProducts } = await import("../lib/products.ts");

for (const [id, status] of [[1, "on_sale"], [2, "on_sale"], [3, "hidden"], [4, "on_sale"]])
  db.prepare("INSERT INTO products (id, stock, sale_status) VALUES (?, 0, ?)").run(id, status);
for (const [user, id, at] of [
  ["me", 1, "2026-12-01"],
  ["me", 2, "2026-12-03"],
  ["me", 3, "2026-12-04"],
  ["other", 4, "2026-12-05"],
  ["other", 1, "2026-12-06"],
])
  db.prepare("INSERT INTO public.likes VALUES (?, ?, ?)").run(user, id, at);

test("내가 찜한 판매 중 상품만 최근 찜한 순서로 돌려준다", async () => {
  const rows = await listLikedProducts("me");
  assert.deepEqual(rows.map((p) => p.id), [2, 1]);
  assert.equal(rows.find((p) => p.id === 1).like_count, 2);
});

test("찜이 없으면 빈 목록이다", async () => {
  assert.deepEqual(await listLikedProducts("nobody"), []);
});
