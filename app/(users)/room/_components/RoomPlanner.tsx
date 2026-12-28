"use client";

import { useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import Image from "next/image";
import { Copy, Undo2, RotateCw, X } from "lucide-react";
import {
  SizeControls,
  PlacementToggle,
  AddOne,
  Enlarge,
  control as action,
  useCatalog,
  rail,
  segment,
} from "../../products/_components/PlannerControls";
import StorageSummary from "../../products/_components/StorageSummary";
import type { ProductCard } from "@/types/product";
import { plannerProducts, sizeIssue } from "@/lib/dimensions";
import { limit } from "@/lib/storage-layout";
import SpaceView, { type Block } from "@/components/product/SpaceView";
import {
  initialLayout,
  moveStructure,
  validRoom,
  furniture,
  openingRect,
  elevations,
  moveFurniture,
  removeFurniture,
  placements,
  poseOf,
  suggest,
  warnings,
  type Layout,
  type Placed,
  type Room,
} from "@/lib/room";
import PlanView from "./PlanView";
import RoomForm from "./RoomForm";

const palette = [
  "#d8ac7e",
  "#98b4ca",
  "#86b4a4",
  "#deb1a7",
  "#c4b7d9",
  "#b1bd80",
];
function sceneBlocks(room: Room, items: Placed[], colors: Map<string, string>) {
  const blocks: Block[] = [];
  const levels = elevations(items);
  for (const item of items) {
    if (!item.height) continue;
    blocks.push({
      ...item,
      z: levels.get(item.key)!,
      height: item.height,
      color: colors.get(item.key)!,
    });
  }
  for (const [i, z] of room.zones.entries())
    blocks.push({
      ...z,
      key: "zone:" + i,
      z: 0,
      height: 0.7,
      color: "#de8a70",
    });
  for (const [i, o] of room.openings.entries()) {
    const door = o.type === "door";
    const height = Math.min(
      room.height * (door ? 0.85 : 0.38),
      door ? 200 : 100,
    );
    blocks.push({
      ...openingRect(room, o, Math.min(6, room.width, room.depth)),
      key: "opening:" + i,
      height,
      z: door ? 0 : room.height * 0.4,
      color: door ? "#c08846" : "#80bed4",
    });
    if (door)
      blocks.push({
        ...openingRect(room, o),
        height: 0.45,
        z: 0,
        color: "#efc675",
      });
  }
  return blocks;
}

function idOf(key: string) {
  return Number(key.split("-")[0]);
}
function asFurniture(p: ProductCard, key: string) {
  const [item] = furniture([{ ...p, quantity: 1 }]);
  return item && { ...item, key };
}

export default function RoomPlanner({ source }: { source?: string }) {
  const { catalog, products, tabs, status, tab } = useCatalog(source);
  const [currentLayout, setCurrentLayout] = useState(initialLayout);
  const [preview, setPreview] = useState<Layout>();
  const [history, setHistory] = useState<Layout[]>([]);
  const [selected, select] = useState<string>();
  const [message, notify] = useState("");
  const previewArea = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"plan" | "3d">("plan");
  const [editing, edit] = useState(false);
  const layout = preview ?? currentLayout;
  const { room } = layout;
  if (!catalog) return status;
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const options = layout.poses.flatMap(({ key }) => {
    const p = byId.get(idOf(key));
    return p ? [asFurniture(p, key)] : [];
  });
  const items = placements(layout, options);
  // 끄는 도중 평면도의 그리기 순서가 바뀌면 잡은 가구를 놓치므로 확정된 배치의 높이를 쓴다.
  const settled = elevations(placements(currentLayout, options));
  const active = items.find((item) => item.key === selected);
  const choices = plannerProducts(room, products, tab).toSorted(
    (a, b) =>
      Number(!!sizeIssue(room, a, true)) - Number(!!sizeIssue(room, b, true)),
  );
  const issues = warnings(room, items);
  const colors = new Map(
    items.map((item, i) => [
      item.key,
      issues.has(item.key) ? "#ea8572" : palette[i % palette.length],
    ]),
  );
  const blocks = sceneBlocks(room, items, colors).map((b) =>
    b.key && b.key === selected ? { ...b, color: "#efa832" } : b,
  );
  const movable = blocks.filter((b) => b.key);
  if (editing && !movable.length) edit(false);
  const counts = new Map<number, number>();
  for (const i of items)
    counts.set(idOf(i.key), (counts.get(idOf(i.key)) ?? 0) + 1);
  const lines = Array.from(counts, ([id, quantity]) => ({
    product: byId.get(id)!,
    quantity,
  }));

  function commit(data: Layout, undo = false) {
    setPreview(undefined);
    notify("");
    if (!undo && JSON.stringify(data) === JSON.stringify(currentLayout)) return;
    setHistory(
      undo ? history.slice(0, -1) : [...history.slice(-29), currentLayout],
    );
    setCurrentLayout(data);
  }
  function move(
    key: string,
    x: number,
    y: number,
    done = true,
    rotation?: number,
  ) {
    let data: Layout | undefined;
    if (key.includes(":")) {
      const next = moveStructure(room, key, x, y);
      if (next) data = { ...layout, room: next };
    } else {
      const item = items.find((i) => i.key === key);
      if (!item) return;
      data = moveFurniture(layout, options, {
        key,
        x: x - item.width / 2,
        y: y - item.depth / 2,
        rotation: rotation ?? item.rotation,
      });
    }
    if (!data) {
      notify("자리가 부족하거나 다른 구조와 겹쳐요.");
      if (done) setPreview(undefined);
      return;
    }
    notify("");
    if (done) commit(data);
    else setPreview(data);
  }
  function add(p: ProductCard) {
    if (layout.poses.length >= limit) {
      notify("방에는 최대 120개까지 배치할 수 있어요.");
      return;
    }
    let index = 0;
    while (layout.poses.some((pose) => pose.key === p.id + "-" + index))
      index++;
    const key = p.id + "-" + index;
    const current = byId.get(p.id);
    if (!current) {
      notify("판매 상태 또는 크기가 변경되었어요.");
      return;
    }
    const placed = suggest(room, items, asFurniture(current, key));
    if (!placed) {
      notify("이 상품은 방보다 커서 놓을 수 없어요.");
      return;
    }
    commit({ room, poses: [...layout.poses, poseOf(placed)] });
    select(key);
    if (!placed.height) setView("plan");
    const area = previewArea.current;
    if (
      area &&
      area.getBoundingClientRect().top < 0 &&
      matchMedia("(max-width: 767px)").matches
    )
      area.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  const editor = {
    boxes: movable,
    select: (i: number) => select(movable[i].key),
    floor: () => select(undefined),
    cancel: () => setPreview(undefined),
    move: (
      i: number,
      x: number,
      y: number,
      done: boolean,
      origin: { width: number; depth: number },
    ) => {
      move(movable[i].key!, x + origin.width / 2, y + origin.depth / 2, done);
    },
  };
  const toggle = movable.length > 0 && (
    <PlacementToggle
      editing={editing}
      onChange={(value) => {
        edit(value);
        setView("3d");
        setPreview(undefined);
      }}
    />
  );
  const scene = (
    <SpaceView
      size={room}
      blocks={blocks}
      room
      placement={toggle}
      editor={editing ? editor : undefined}
    />
  );
  const undo = !!history.length && (
    <button
      type="button"
      className={action + " min-w-11"}
      aria-label="실행 취소"
      title="실행 취소"
      onClick={() => {
        commit(history.at(-1)!, true);
        select(undefined);
      }}
    >
      <Undo2 size={14} />
    </button>
  );
  const alerts = (
    <>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      {!!issues.size && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          배치 확인 · {Array.from(new Set(issues.values())).join(" · ")}
        </p>
      )}
    </>
  );
  return (
    <section aria-label="방 배치" className="space-y-3">
      <SizeControls
        kind="room"
        size={room}
        resize={(size) => {
          const next = { ...room, ...size };
          if (
            !validRoom(next) ||
            items.some(
              (p) =>
                p.x + p.width > size.width + 1e-6 ||
                p.y + p.depth > size.depth + 1e-6 ||
                (p.height ?? 0) > size.height,
            )
          )
            return false;
          commit({ ...layout, room: next });
          return true;
        }}
      />
      <div className={rail + " md:hidden"}>
        <button
          className={segment}
          aria-pressed={view === "plan"}
          onClick={() => setView("plan")}
        >
          평면도
        </button>
        <button
          className={segment}
          aria-pressed={view === "3d"}
          onClick={() => setView("3d")}
        >
          3D 보기
        </button>
      </div>
      <div ref={previewArea} className="grid scroll-mt-36 gap-4 md:grid-cols-2">
        <div
          className={
            (view === "plan" ? "block" : "hidden") +
            " group relative h-64 rounded-[20px] bg-[#efeee2] p-3 sm:h-84 md:block"
          }
        >
          <PlanView
            room={room}
            items={items}
            levels={settled}
            selected={selected}
            colors={colors}
            select={select}
            move={move}
            cancel={editor.cancel}
          />
          <span className="pointer-events-none absolute bottom-2 left-2 hidden rounded-full bg-card px-3 py-1 text-xs group-has-[:focus-visible]:block">
            방향키로 이동 · Shift와 함께 10 cm
          </span>
        </div>
        <div
          className={
            (view === "3d" ? "block" : "hidden") +
            " relative h-72 sm:h-84 md:block"
          }
        >
          {scene}
          <div className="absolute top-2 right-3">
            <Enlarge tools={alerts}>{scene}</Enlarge>
          </div>
        </div>
      </div>
      {!!items.length && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          {undo}
          <select
            aria-label="배치한 가구 선택"
            className="h-11 w-full min-w-0 flex-1 cursor-pointer truncate rounded-xl border px-2 sm:max-w-64"
            value={active?.key ?? ""}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">가구 {items.length}개</option>
            {items.map((p, i) => (
              <option key={p.key} value={p.key}>
                {i + 1}. {p.name} {issues.get(p.key)}
              </option>
            ))}
          </select>
          {active && (
            <div className="flex w-full flex-wrap items-center gap-1 lg:w-auto max-sm:[&>button]:px-2 max-sm:[&>button]:text-xs">
              <span className="shrink-0 text-xs text-muted-foreground max-sm:mr-auto">
                {active.width}×{active.depth} cm · {active.rotation}°
              </span>
              <button
                className={action}
                onClick={() =>
                  move(
                    active.key,
                    active.x + active.width / 2,
                    active.y + active.depth / 2,
                    true,
                    (active.rotation + 90) % 360,
                  )
                }
              >
                <RotateCw size={14} />
                90° 회전
              </button>
              <button
                className={action}
                onClick={() => add(byId.get(idOf(active.key))!)}
              >
                <Copy size={14} />
                복제
              </button>
              <button
                className={action}
                onClick={() => {
                  commit(removeFurniture(layout, active.key));
                  select(undefined);
                }}
              >
                <X size={14} />
                삭제
              </button>
            </div>
          )}
        </div>
      )}
      {alerts}
      <RoomForm
        items={items}
        undo={items.length ? null : undo}
        room={room}
        selected={selected}
        update={(room, key) => {
          commit({ ...layout, room });
          select(key);
        }}
      />

      <div>
        <h2 className="mt-5 mb-1 text-lg font-bold">가구 놓기</h2>
        {tabs}
        {products.length > 0 && !choices.length && (
          <p className="py-4 text-sm">이 공간에 맞는 상품이 없어요.</p>
        )}
        <div className="mt-2 grid max-h-72 grid-cols-1 gap-x-5 gap-y-1 overflow-y-auto pr-1 [scrollbar-width:thin] sm:grid-cols-2 lg:grid-cols-3">
          {choices.map((p) => (
            <div
              key={p.id}
              className="flex min-w-0 items-center gap-3 p-2 text-sm"
            >
              {p.image_url && (
                <Image
                  alt=""
                  src={p.image_url}
                  width={44}
                  height={44}
                  className="size-14 shrink-0 rounded-xl bg-white object-contain"
                />
              )}
              <span className="min-w-0 flex-1 text-xs leading-[1.125rem]">
                <span
                  title={p.name}
                  className="block truncate text-[15px] leading-[1.125rem] font-semibold max-sm:line-clamp-2 max-sm:whitespace-normal"
                >
                  {p.name}
                </span>
                <span className="block text-muted-foreground">
                  {!!p.width_cm && !!p.depth_cm && (
                    <>
                      {p.width_cm}×{p.depth_cm}
                      {p.height_cm
                        ? "×" + p.height_cm + " cm"
                        : " cm · 평면도만"}
                    </>
                  )}
                </span>
                <span className="block font-medium">
                  {formatPrice(p.price)}
                </span>
              </span>
              {sizeIssue(room, p, true) ? (
                <span className="text-xs text-destructive">
                  {sizeIssue(room, p, true)}
                </span>
              ) : (
                <AddOne name={p.name} onClick={() => add(p)} />
              )}
            </div>
          ))}
        </div>
      </div>
      <StorageSummary
        key={lines.map((l) => l.product.id + "-" + l.quantity).join(",")}
        lines={lines}
      />
    </section>
  );
}
