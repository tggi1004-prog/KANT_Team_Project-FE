import { useState, useMemo, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Minus,
  RotateCw,
  Copy,
  Trash2,
  Undo2,
  Layers,
  Scan,
  ChevronDown,
  Info,
} from "lucide-react";
import SpaceView from "@/components/product/SpaceView";
import { formatPrice } from "@/lib/format";
import { cropPacked, packProduct, type Placement } from "@/lib/packing";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  limit,
  gaps,
  fit,
  fill,
  moveBox,
  settleBoxes,
  stackBox,
  removeOneIndex,
  arrangeMixed,
  volume,
  resizeBoxes,
  type StorageBox,
  type Measured,
  type Region,
} from "@/lib/storage-layout";
import type { ProductCard } from "@/types/product";
import { axes, plannerProducts, sizeIssue, type Size } from "@/lib/dimensions";
import {
  Enlarge,
  SizeControls,
  control,
  PlacementToggle,
  AddOne,
  OutlineAction,
} from "./PlannerControls";
import StorageSummary from "./StorageSummary";

const chip = control + " min-w-11 px-2! max-sm:text-xs max-sm:gap-1";
const colors = [
  "#77a398",
  "#cf946a",
  "#91a8c7",
  "#b89bb5",
  "#baa567",
  "#86ae72",
];
const dimensions = (s: Size) =>
  s.width + "×" + s.depth + "×" + s.height + " cm";
const coords = (s: Region) => [s.x, s.y, s.z].join(", ") + " cm";

export default function StorageEditor({
  start,
  products,
  catalog,
  tabs,
  tab,
  find,
}: {
  start: Size;
  products: ProductCard[];
  catalog: Measured[];
  tabs: ReactNode;
  tab: "find" | "cart" | "liked";
  find: () => void;
}) {
  const [size, setSize] = useState(start);
  const [layout, setLayout] = useState<Placement>({ boxes: [] });
  const { boxes, extra = 0, perLevel } = layout;
  const total = boxes.length + extra;
  const [history, setHistory] = useState<{ size: Size; layout: Placement }[]>(
    [],
  );
  const [editing, edit] = useState(false);
  const [expanded, expand] = useState<number>();
  const [selected, select] = useState<number>();
  const [moving, drag] = useState<StorageBox>();
  const [gapIndex, openGap] = useState<number>();
  const [preview, previewBox] = useState<StorageBox>();
  const [stacking, stack] = useState(false);
  const [message, say] = useState("");

  const byId = new Map(catalog.map((p) => [p.id, p]));
  const available = useMemo(
    () => (boxes.length < limit ? gaps(size, boxes) : []),
    [size, boxes],
  );
  const gap = gapIndex !== undefined ? available[gapIndex] : undefined;
  const choices = plannerProducts(size, products, tab);
  const options = gap
    ? choices.filter((p) => {
        const measured = byId.get(p.id);
        return measured && fit(gap, measured);
      })
    : choices.toSorted(
        (a, b) => Number(!!sizeIssue(size, a)) - Number(!!sizeIssue(size, b)),
      );
  const active = selected === undefined ? undefined : boxes[selected];
  const counts = new Map<number, number>();
  for (const b of boxes)
    counts.set(b.productId, (counts.get(b.productId) ?? 0) + 1);
  if (extra) counts.set(boxes[0].productId, total);
  const lines = Array.from(counts, ([id, quantity]) => ({
    product: byId.get(id)!,
    quantity,
  }));
  const percent = Math.round(
    (100 * lines.reduce((n, l) => n + volume(l.product) * l.quantity, 0)) /
      volume(size),
  );
  const change = (i: number, b: StorageBox) =>
    boxes.map((o, j) => (i === j ? { ...b, positioned: true } : o));
  const dragResult =
    moving && selected !== undefined
      ? settleBoxes(size, change(selected, moving))
      : undefined;
  const invalid = dragResult?.error;
  const visibleBoxes = dragResult && !invalid ? dragResult.boxes : boxes;
  const ghost =
    selected !== undefined && dragResult
      ? dragResult.boxes[selected]
      : (preview ?? gap);

  function resize(next: Size) {
    if (axes.every((axis) => size[axis] === next[axis])) return true;
    const kept = extra
      ? cropPacked(layout, next)
      : { boxes: resizeBoxes(next, boxes) };
    const removed = total - kept.boxes.length - (kept.extra ?? 0);
    apply(kept, undefined, next);
    if (removed) say("새 공간에 맞지 않는 " + removed + "개를 뺐어요.");
    return true;
  }
  function reset() {
    expand(undefined);
    stack(false);
    previewBox(undefined);
    openGap(undefined);
    drag(undefined);
    say("");
  }
  function load(next: Placement, nextSize: Size, index?: number) {
    reset();
    setSize(nextSize);
    setLayout(next);
    if (!next.boxes.length || next.boxes.length > limit) edit(false);
    select(index);
  }
  function apply(next: Placement, index?: number, nextSize = size) {
    setHistory([...history.slice(-29), { size, layout }]);
    load(next, nextSize, index);
  }
  function undo() {
    const prev = history.at(-1);
    if (!prev) return;
    setHistory(history.slice(0, -1));
    load(prev.layout, prev.size);
  }
  function commit(next: StorageBox[], index?: number) {
    const { boxes: settled, error } = settleBoxes(size, next);
    if (error) {
      reset();
      say(error);
      return;
    }
    apply({ boxes: settled }, index);
  }
  function autoFill(p: Measured) {
    const packed = packProduct(size, p);
    if (!packed.boxes.length) {
      say(sizeIssue(size, p) || "공간이 부족해요.");
      return;
    }
    apply(packed);
  }
  function arrange() {
    let next: StorageBox[] | undefined;
    if (lines.length === 1) {
      const packed = packProduct(size, lines[0].product);
      if (packed.boxes.length >= total)
        next = packed.boxes.toSorted((a, b) => a.z - b.z).slice(0, total);
    }
    next ??= arrangeMixed(size, boxes, byId);
    if (!next) {
      say("모두 들어갈 자리가 없어 배치를 유지했어요.");
      return;
    }
    commit(next);
  }
  function add(p: Measured, many = false) {
    if (total >= limit) {
      say("직접 배치는 120개까지 가능해요.");
      return;
    }
    const next = fill(size, boxes, p, many ? limit : 1);
    if (next.length === boxes.length) {
      say("들어갈 빈 공간이 없어요.");
      return;
    }
    commit(next, editing ? (selected ?? next.length - 1) : undefined);
  }
  function remove(index: number) {
    if (index < 0) return;
    const remaining = boxes.filter((_, i) => i !== index);
    const focus =
      selected === undefined || selected === index
        ? undefined
        : selected > index
          ? selected - 1
          : selected;
    commit(remaining, focus);
  }
  function decrease(id: number) {
    if (total > limit) {
      apply({
        ...layout,
        boxes: extra ? boxes : boxes.slice(0, -1),
        extra: Math.max(0, extra - 1),
        perLevel: undefined,
      });
      return;
    }
    remove(removeOneIndex(boxes, id));
  }
  function toggleEditing(next: boolean) {
    if (next && total > limit) {
      if (
        !window.confirm(
          "직접 배치할 수 있는 첫 120개만 남길까요? 실행 취소로 되돌릴 수 있어요.",
        )
      )
        return;
      apply({ boxes: boxes.slice(0, limit) });
    }
    reset();
    select(undefined);
    edit(next);
  }
  function pick(index: number) {
    if (stacking && active && selected !== undefined && index !== selected) {
      const result = stackBox(size, boxes, selected, index);
      if (result.error) {
        reset();
        say(result.error);
      } else apply({ boxes: result.boxes }, selected);
    } else {
      reset();
      select(index);
    }
  }
  function chooseGap(i: number) {
    reset();
    select(undefined);
    openGap(i);
    find();
  }
  const editor = {
    boxes,
    select: pick,
    floor: (x: number, y: number) => {
      const i = available.findIndex(
        (g) =>
          g.z === 0 &&
          x >= g.x &&
          y >= g.y &&
          x <= g.x + g.width &&
          y <= g.y + g.depth,
      );
      if (i >= 0 && boxes.length < limit) chooseGap(i);
    },
    move: (index: number, x: number, y: number, done: boolean) => {
      const next = moveBox(
        size,
        boxes.filter((_, i) => i !== index),
        boxes[index],
        x,
        y,
      );
      if (done) commit(change(index, next), index);
      else drag(next);
    },
    cancel: () => drag(undefined),
  };

  const scene = (
    <SpaceView
      size={size}
      onNudge={
        editing && active && selected !== undefined
          ? (dx, dy) =>
              commit(
                change(selected, {
                  ...active,
                  x: +(active.x + dx).toFixed(1),
                  y: +(active.y + dy).toFixed(1),
                }),
                selected,
              )
          : undefined
      }
      placement={
        total > 0 && (
          <PlacementToggle editing={editing} onChange={toggleEditing} />
        )
      }
      editor={editing ? editor : undefined}
      blocks={visibleBoxes.flatMap((b, i) =>
        moving && i === selected
          ? []
          : [
              {
                ...b,
                color:
                  i === selected
                    ? "#e2a03d"
                    : colors[b.productId % colors.length],
              },
            ],
      )}
      ghost={
        ghost
          ? {
              ...ghost,
              color: invalid
                ? "#dd3028"
                : gap && !preview
                  ? "#8fbfa9"
                  : "#39ad86",
            }
          : undefined
      }
    />
  );
  const feedback =
    invalid ||
    message ||
    (moving && ghost && coords(ghost)) ||
    (stacking && "받칠 상자를 선택하세요.");
  const canRecommend = available.length > 0 && !stacking && !gap;
  return (
    <section aria-label="수납 공간 채우기" className="space-y-2">
      <SizeControls kind="storage" size={size} resize={resize} />
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <div className="min-w-0">
          <div className="relative h-72 sm:h-84">
            {scene}
            <div className="absolute top-2 right-3">
              <Enlarge
                tools={
                  <>
                    <span className="text-sm text-primary">
                      {dimensions(size)}
                      {total > 0 && " · " + percent + "%"}
                    </span>
                    {feedback && (
                      <span role="status" className="text-sm">
                        {feedback}
                      </span>
                    )}
                  </>
                }
              >
                {scene}
              </Enlarge>
            </div>
          </div>
          {(total > 0 || history.length > 0) && (
            <div className="mt-1 flex items-center gap-0.5 text-sm">
              {editing && total > 0 ? (
                <select
                  className="h-11 min-w-0 flex-1 cursor-pointer truncate rounded-xl border bg-card px-2"
                  aria-label="편집할 상품"
                  value={selected ?? ""}
                  onChange={(e) => {
                    if (!e.target.value) {
                      reset();
                      select(undefined);
                    } else pick(Number(e.target.value));
                  }}
                >
                  <option value="">
                    배치 {total}개 · {percent}% 사용
                  </option>
                  {boxes.map((b, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {byId.get(b.productId)?.name}
                    </option>
                  ))}
                </select>
              ) : (
                total > 0 && (
                  <Popover>
                    <PopoverTrigger
                      className="mr-auto inline-flex min-h-11 min-w-0 cursor-pointer items-center gap-1 rounded-xl text-left font-semibold text-primary"
                      aria-label={"배치 " + total + "개, 계산 기준과 상품 정보"}
                    >
                      <span className="truncate">
                        {perLevel ? "예상 " : "배치 "}
                        {total.toLocaleString("ko-KR")}개
                      </span>
                      <ChevronDown size={15} className="shrink-0" />
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="max-h-72 gap-2 overflow-y-auto"
                    >
                      {lines.map(({ product, quantity }) => (
                        <Link
                          className="flex min-h-11 items-center gap-1 text-primary hover:underline"
                          key={product.id}
                          href={"/products/" + product.id}
                        >
                          <span className="truncate">{product.name}</span>
                          <span className="ml-auto shrink-0">
                            {quantity.toLocaleString("ko-KR")}개
                          </span>
                        </Link>
                      ))}
                      <strong>공간 {percent}% 사용</strong>
                      {perLevel && (
                        <p>
                          한 층에 {perLevel}개 × {total / perLevel}층
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        가로와 깊이를 바꿔 계산한 예상 수량으로 실제 배치에 따라
                        달라져요.
                      </p>
                    </PopoverContent>
                  </Popover>
                )
              )}
              {total > 0 && total <= limit && !stacking && !gap && (
                <button className={chip} onClick={arrange}>
                  자동 정렬
                </button>
              )}
              {canRecommend && total > 0 && (
                <button
                  className={chip}
                  title="빈 공간에 맞는 상품"
                  aria-label="빈 공간에 맞는 상품"
                  onClick={() => chooseGap(0)}
                >
                  <Scan size={17} />
                  <span className="hidden sm:inline">빈 공간 추천</span>
                </button>
              )}
              {!!history.length && (
                <button
                  className={chip}
                  aria-label="실행 취소"
                  title="실행 취소"
                  onClick={undo}
                >
                  <Undo2 size={17} />
                </button>
              )}
              {total > 0 && (
                <button className={chip} onClick={() => apply({ boxes: [] })}>
                  비우기
                </button>
              )}
            </div>
          )}
          {active && selected !== undefined && editing && (
            <div className="flex items-center justify-between">
              <Popover>
                <PopoverTrigger
                  aria-label="크기와 위치"
                  title="크기와 위치"
                  className={chip}
                >
                  <Info size={17} />
                </PopoverTrigger>
                <PopoverContent align="start" className="gap-1">
                  <Link
                    className="font-semibold text-primary hover:underline"
                    href={"/products/" + active.productId}
                  >
                    {byId.get(active.productId)?.name}
                  </Link>
                  <span>{dimensions(active)}</span>
                  <span>
                    왼쪽 {active.x}, 뒤 {active.y}, 바닥 {active.z} cm
                  </span>
                </PopoverContent>
              </Popover>
              <button
                className={chip}
                aria-label="90° 회전"
                onClick={() =>
                  commit(
                    change(selected, {
                      ...active,
                      width: active.depth,
                      depth: active.width,
                    }),
                    selected,
                  )
                }
              >
                <RotateCw size={15} />
                회전
              </button>
              {total > 1 && (
                <button
                  className={chip}
                  aria-pressed={stacking}
                  onClick={() => stack(!stacking)}
                >
                  <Layers size={15} />
                  {stacking ? "쌓기 취소" : "위에 쌓기"}
                </button>
              )}
              <button
                className={chip}
                onClick={() => add(byId.get(active.productId)!)}
              >
                <Copy size={15} />
                복제
              </button>
              <button className={chip} onClick={() => remove(selected)}>
                <Trash2 size={15} />
                삭제
              </button>
            </div>
          )}
          {feedback && (
            <p className="text-sm" role="status">
              {feedback}
            </p>
          )}
          {total >= limit && (
            <p className="text-xs text-muted-foreground">
              직접 배치는 {limit}개까지 가능해요.
              {extra > 0 && " 처음 500개만 표시해요."}
            </p>
          )}
        </div>
        <div className="min-w-0">
          {!gap && (
            <>
              {!total && (
                <div className="flex min-h-11 items-center justify-between gap-1">
                  <h2 className="text-base font-semibold">
                    채울 상품 고르기
                    <span className="sr-only"> {options.length}종</span>
                  </h2>
                  {canRecommend && (
                    <button className={chip} onClick={() => chooseGap(0)}>
                      <Scan size={16} />빈 공간 추천
                    </button>
                  )}
                </div>
              )}
              {tabs}
            </>
          )}
          {gap && (
            <>
              <div className="flex items-center gap-1 text-sm">
                <select
                  className="h-11 min-w-0 flex-1 cursor-pointer truncate rounded-xl border bg-card px-2 text-sm"
                  aria-label="빈 공간 선택"
                  value={gapIndex}
                  onChange={(e) => chooseGap(Number(e.target.value))}
                >
                  {available.map((g, i) => (
                    <option key={i} value={i}>
                      {i + 1}. {dimensions(g)} · {coords(g)}
                    </option>
                  ))}
                </select>
                <button
                  className={
                    chip +
                    " bg-primary text-primary-foreground! hover:bg-primary/90!"
                  }
                  disabled={!preview}
                  onClick={() =>
                    preview &&
                    commit(
                      [...boxes, { ...preview, positioned: true }],
                      boxes.length,
                    )
                  }
                >
                  여기에 놓기
                </button>
                <button className={chip} onClick={reset}>
                  취소
                </button>
              </div>
              <p className="py-1 text-xs text-muted-foreground">
                빈 공간 {dimensions(gap)} · 왼쪽 {gap.x}, 뒤 {gap.y}, 바닥{" "}
                {gap.z} cm
              </p>
            </>
          )}
          {!options.length && (gap || products.length > 0) && (
            <p className="py-4 text-sm">
              {gap
                ? "이 자리에 맞는 상품이 없어요. 다른 빈 공간을 선택해 보세요."
                : "이 공간에 맞는 상품이 없어요."}
            </p>
          )}
          <div
            className="mt-1 max-h-56 divide-y divide-border/50 overflow-y-auto pr-1 [scrollbar-width:thin] lg:max-h-[288px]"
            aria-label="수납 상품"
          >
            {options.map((product) => {
              const p = byId.get(product.id);
              if (!p)
                return (
                  <div
                    key={product.id}
                    className="flex min-h-14 items-center justify-between gap-2 px-2 text-sm text-muted-foreground"
                  >
                    <span className="truncate">{product.name}</span>
                    <span className="shrink-0 text-xs">
                      {sizeIssue(size, product) || "크기 정보 없음"}
                    </span>
                  </div>
                );
              const n = counts.get(p.id) ?? 0;
              const issue = sizeIssue(size, p);
              const opened = expanded === p.id;
              const canAdd = available.some((g) => fit(g, p));
              return (
                <div key={p.id}>
                  <div
                    className={
                      "flex min-w-0 items-center gap-2 rounded-xl p-1.5 " +
                      (n ? "bg-primary/5" : "")
                    }
                  >
                    {p.image_url && (
                      <Image
                        alt=""
                        width={52}
                        height={52}
                        src={p.image_url}
                        className="size-12 shrink-0 rounded-xl bg-white object-contain"
                      />
                    )}
                    <div className="min-w-0 flex-1 text-xs">
                      <span
                        className="block truncate text-sm font-semibold"
                        title={p.name}
                      >
                        {p.name}
                      </span>
                      <div className="flex items-center justify-between gap-1">
                        <span className="min-w-0">
                          <span className="block text-muted-foreground">
                            {dimensions(p)}
                            {issue && (
                              <span className="text-destructive">
                                {" "}
                                · {issue}
                              </span>
                            )}
                          </span>
                          <span className="font-medium">
                            {formatPrice(p.price)}
                          </span>
                        </span>
                        {!issue && gap && (
                          <OutlineAction
                            name={p.name}
                            label="미리 보기"
                            pressed={preview?.productId === p.id}
                            onClick={() => previewBox(fit(gap, p))}
                          />
                        )}
                        {!issue && !gap && (
                          <div
                            className={
                              "flex shrink-0 items-center " +
                              (total ? "" : "gap-1")
                            }
                          >
                            {total ? (
                              <button
                                className={chip}
                                aria-expanded={opened}
                                aria-label={p.name + " 더 보기"}
                                title="더 보기"
                                onClick={() =>
                                  expand(opened ? undefined : p.id)
                                }
                              >
                                <ChevronDown
                                  className={opened ? "rotate-180" : ""}
                                  size={16}
                                />
                              </button>
                            ) : (
                              <OutlineAction
                                name={p.name}
                                label="자동 채우기"
                                onClick={() => autoFill(p)}
                              />
                            )}
                            {n > 0 && (
                              <>
                                <button
                                  className={chip}
                                  aria-label={p.name + " 하나 빼기"}
                                  onClick={() => decrease(p.id)}
                                >
                                  <Minus size={16} />
                                </button>
                                <span className="min-w-5 max-w-14 truncate text-center text-sm tabular-nums">
                                  {n}
                                </span>
                              </>
                            )}
                            <AddOne
                              name={p.name}
                              disabled={!canAdd}
                              title={canAdd ? undefined : "빈 공간이 부족해요"}
                              onClick={() => add(p)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {opened && !gap && (
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      <Link
                        className={chip + " mr-auto"}
                        href={"/products/" + p.id}
                      >
                        상세 보기
                      </Link>
                      {canAdd && (
                        <button className={chip} onClick={() => add(p, true)}>
                          남은 공간 채우기
                        </button>
                      )}
                      <button className={chip} onClick={() => autoFill(p)}>
                        이 상품만 채우기
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <StorageSummary
        stacked={boxes.some((b) => b.z > 0)}
        key={lines.map((l) => l.product.id + "-" + l.quantity).join(",")}
        lines={lines}
      />
    </section>
  );
}
