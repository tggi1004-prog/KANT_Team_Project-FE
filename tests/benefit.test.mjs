import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { BENEFITS, getBenefitStatus } from "../lib/benefit.ts";

test("경계 금액에서 가장 큰 할인 하나만 적용한다", () => {
  const cases = [
    [0, 0],
    [29_999, 0],
    [30_000, 1_000],
    [49_999, 1_000],
    [50_000, 3_000],
    [149_999, 3_000],
    [150_000, 20_000],
    [218_600, 20_000],
  ];
  for (const [total, discount] of cases) {
    const status = getBenefitStatus(total);
    assert.equal(status.discount, discount, String(total));
    assert.equal(status.payable, total - discount, String(total));
  }
});

test("화면과 DB의 혜택 금액이 같다", () => {
  for (const file of ["schema.sql", "add-order-discount.sql"]) {
    const sql = readFileSync(new URL(`../db/${file}`, import.meta.url), "utf8");
    const rules = [...sql.matchAll(/when p_subtotal >= (\d+) then (\d+)/g)].map(
      ([, goal, discount]) => ({ goal: Number(goal), discount: Number(discount) }),
    );
    assert.deepEqual(rules.reverse(), BENEFITS, file);
  }
});
