export const planners = ["storage", "room"] as const;
export type Planner = (typeof planners)[number];

type Query = string | URLSearchParams;

// 자동으로 건 storage 앞의 카테고리를 URL에 두어, 새로고침·뒤로 가기 후에도 닫을 때 무엇을 되돌릴지 압니다.
const AUTO = "auto";

export function parsePlanner(value: unknown): Planner | undefined {
  return planners.find((p) => p === value);
}

type State = { planner?: unknown; category?: unknown; auto?: unknown };

export function autoCategory({ planner, category, auto }: State) {
  if (planner !== "storage" || category !== "storage") return undefined;
  return typeof auto === "string" ? auto : undefined;
}

function restore(params: URLSearchParams) {
  const previous = autoCategory({
    planner: params.get("planner"),
    category: params.get("category"),
    auto: params.get(AUTO),
  });
  params.delete(AUTO);
  if (previous === undefined) return;
  if (previous) params.set("category", previous);
  else params.delete("category");
  params.delete("page");
}

export function plannerQuery(search: Query, next?: Planner) {
  const params = new URLSearchParams(search);
  const opening = next === "storage" && params.get("planner") !== "storage";
  restore(params);
  if (next) params.set("planner", next);
  else params.delete("planner");
  const category = params.get("category");
  if (opening && category !== "storage") {
    params.set("category", "storage");
    params.set(AUTO, category ?? "");
    params.delete("page");
  }
  return params;
}

export function undoAutoCategory(search: Query) {
  const params = new URLSearchParams(search);
  restore(params);
  return params;
}
