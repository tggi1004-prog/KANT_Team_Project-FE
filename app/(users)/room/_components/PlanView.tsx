"use client";

import { useId, useRef, type PointerEvent, type KeyboardEvent } from "react";
import { openingRect, type Placed, type Room, type Rect } from "@/lib/room";

type Props = {
  room: Room;
  items: Placed[];
  levels: Map<string, number>;
  selected?: string;
  colors: Map<string, string>;
  select: (key: string) => void;
  move: (key: string, x: number, y: number, done: boolean) => void;
  cancel: () => void;
};

const directions: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

export default function PlanView({
  room,
  items,
  levels,
  selected,
  colors,
  select,
  move,
  cancel,
}: Props) {
  const drag = useRef<{ key: string; x: number; y: number } | null>(null);
  const gridId = useId();
  const scale = Math.max(room.width, room.depth) / 320;
  const drawn = items
    .map((item, i) => ({ item, i }))
    .sort(
      (a, b) =>
        b.item.width * b.item.depth - a.item.width * a.item.depth ||
        (levels.get(a.item.key) ?? 0) - (levels.get(b.item.key) ?? 0),
    );
  function point(e: PointerEvent<SVGGElement>) {
    const svg = e.currentTarget.ownerSVGElement!;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
  }
  function handlers(key: string, rect: Rect, label: string) {
    const cx = rect.x + rect.width / 2,
      cy = rect.y + rect.depth / 2;
    function dragTo(e: PointerEvent<SVGGElement>) {
      const offset = drag.current;
      if (
        !offset ||
        offset.key !== key ||
        !e.currentTarget.hasPointerCapture(e.pointerId)
      )
        return;
      const p = point(e);
      const x = p.x - offset.x,
        y = p.y - offset.y;
      const done = e.type === "pointerup";
      if (done) drag.current = null;
      move(key, x, y, done);
    }
    return {
      role: "button",
      tabIndex: 0,
      "aria-label": label + " 이동",
      "aria-pressed": selected === key,
      className:
        "cursor-grab focus-visible:outline-2 focus-visible:outline-primary active:cursor-grabbing",
      onFocus: () => select(key),
      onPointerDown: (e: PointerEvent<SVGGElement>) => {
        if (!e.isPrimary) return;
        const p = point(e);
        drag.current = { key, x: p.x - cx, y: p.y - cy };
        e.currentTarget.setPointerCapture(e.pointerId);
        select(key);
      },
      onPointerMove: dragTo,
      onPointerUp: dragTo,
      onLostPointerCapture: () => {
        if (drag.current) {
          drag.current = null;
          cancel();
        }
      },
      onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          select(key);
          return;
        }
        const dir = directions[e.key];
        if (!dir) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const wall = e.ctrlKey && key.startsWith("opening:");
        move(
          key,
          wall && dir[0] ? (dir[0] > 0 ? room.width : 0) : cx + dir[0] * step,
          wall && dir[1] ? (dir[1] > 0 ? room.depth : 0) : cy + dir[1] * step,
          true,
        );
      },
    };
  }
  return (
    <svg
      aria-label="방 평면도"
      className="h-full w-full touch-none select-none"
      viewBox={[
        -20 * scale,
        -22 * scale,
        room.width + 40 * scale,
        room.depth + 38 * scale,
      ].join(" ")}
    >
      <defs>
        <pattern
          width={Math.max(10, scale * 10)}
          height={Math.max(10, scale * 10)}
          patternUnits="userSpaceOnUse"
          id={gridId}
        >
          <path
            d="M0 0 H10000 M0 0 V10000"
            fill="none"
            stroke="#dfdcca"
            strokeWidth={scale}
          />
        </pattern>
      </defs>
      <rect width={room.width} height={room.depth} fill="#fffef9" />
      <rect
        width={room.width}
        height={room.depth}
        fill={`url(#${gridId})`}
        stroke="#637560"
        strokeWidth={3 * scale}
      />
      <g fill="#46543e" fontSize={12 * scale} textAnchor="middle">
        <text x={room.width / 2} y={-8 * scale}>
          {room.width} cm
        </text>
        <text
          transform={
            "translate(" + -7 * scale + " " + room.depth / 2 + ") rotate(-90)"
          }
        >
          {room.depth} cm
        </text>
      </g>
      {room.zones.map((z, i) => (
        <g key={i} {...handlers("zone:" + i, z, z.label)}>
          <rect
            x={z.x}
            y={z.y}
            width={z.width}
            height={z.depth}
            fill="#fbdad1"
            stroke={selected === "zone:" + i ? "#194933" : "#b46348"}
            strokeWidth={selected === "zone:" + i ? 3 * scale : scale}
            strokeDasharray={4 * scale}
          />
          <text
            x={z.x + z.width / 2}
            y={z.y + z.depth / 2}
            textAnchor="middle"
            fill="#893e24"
            fontSize={10 * scale}
          >
            {z.label.slice(0, 6)}
          </text>
        </g>
      ))}
      {drawn.map(({ item, i }) => {
        const active = item.key === selected;
        const fontSize = Math.min(
          scale * 13,
          item.width * 0.45,
          item.depth * 0.55,
        );
        return (
          <g
            key={item.key}
            {...handlers(item.key, item, i + 1 + ". " + item.name)}
          >
            <title>{item.name}</title>
            {active && (
              <rect
                x={item.x - 4 * scale}
                y={item.y - 4 * scale}
                width={item.width + 8 * scale}
                height={item.depth + 8 * scale}
                rx={6 * scale}
                fill="none"
                stroke="#1d442c"
                strokeWidth={scale}
                pointerEvents="none"
              />
            )}
            <rect
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.depth}
              rx={3 * scale}
              fill={colors.get(item.key)}
              fillOpacity={0.9}
              stroke={active ? "#1d442c" : "#fff"}
              strokeWidth={(active ? 2.5 : 1) * scale}
            />
            <text
              x={item.x + item.width / 2}
              y={item.y + item.depth / 2}
              dominantBaseline="middle"
              textAnchor="middle"
              fontSize={fontSize}
              fontWeight="bold"
              fill="#172c25"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      {room.openings.map((o, i) => {
        const rect = openingRect(room, o);
        const strip = openingRect(room, o, 6 * scale);
        return (
          <g
            key={i}
            {...handlers(
              "opening:" + i,
              openingRect(room, o, 2),
              o.type === "door" ? "문" : "창문",
            )}
          >
            {o.type === "door" && (
              <>
                <rect
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.depth}
                  fill="#fae7b6"
                  fillOpacity={0.45}
                  pointerEvents="none"
                  stroke="#bb8527"
                  strokeDasharray={4 * scale}
                />
                <text
                  x={rect.x + rect.width / 2}
                  y={rect.y + rect.depth / 2}
                  textAnchor="middle"
                  fontSize={12 * scale}
                  fill="#805626"
                  pointerEvents="none"
                >
                  문
                </text>
              </>
            )}
            <rect
              x={strip.x}
              y={strip.y}
              width={strip.width}
              height={strip.depth}
              fill={
                selected === "opening:" + i
                  ? "#186348"
                  : o.type === "door"
                    ? "#b57928"
                    : "#4697b2"
              }
              stroke="transparent"
              strokeWidth={24 * scale}
            />
          </g>
        );
      })}
    </svg>
  );
}
