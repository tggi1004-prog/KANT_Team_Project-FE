"use client";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { newOpening, newZone, walls, type Room, type Rect } from "@/lib/room";
import BhButton from "@/components/ui/common/BhButton";

const chip =
  "group inline-flex min-h-11 min-w-0 max-w-full cursor-pointer items-center rounded-full text-xs text-primary";
const chipContent =
  "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-primary/5 px-2 group-hover:bg-primary/15 group-aria-pressed:bg-primary/10";
const field =
  "h-11 min-w-0 rounded-xl border border-input bg-card px-2 text-base sm:text-sm";
function Field({
  name,
  label,
  value,
  compact = false,
}: {
  name: string;
  label: string;
  value: number;
  compact?: boolean;
}) {
  return (
    <label
      className={
        "flex h-11 min-w-0 items-center gap-1 rounded-xl border border-input bg-card px-2 text-xs text-muted-foreground focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 " +
        (compact ? "w-[5.5rem]" : "w-28 max-sm:flex-1")
      }
    >
      <span className={compact ? "sr-only" : "shrink-0"}>{label}</span>
      <input
        className="h-full min-w-0 flex-1 text-center text-base tabular-nums text-foreground outline-none sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        aria-label={label + " (cm)"}
        type="number"
        name={name}
        inputMode="decimal"
        min="0.1"
        step="0.1"
        max="9999.9"
        required
        defaultValue={value}
      />
      <span>cm</span>
    </label>
  );
}
export default function RoomForm({
  room,
  items,
  selected,
  undo,
  update,
}: {
  room: Room;
  items: Rect[];
  selected?: string;
  undo: ReactNode;
  update: (room: Room, key?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useId();
  function close() {
    setError("");
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  const [kind, setKind] = useState("door");
  const [error, setError] = useState("");
  const count = room.openings.length + room.zones.length;
  const isZone = kind === "zone";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!open) return;
    if (!e.currentTarget.checkValidity()) {
      setError("크기는 0.1~9999.9 cm 사이로 소수점 한 자리까지 입력해 주세요.");
      e.currentTarget.querySelector<HTMLInputElement>("input:invalid")?.focus();
      return;
    }
    const form = new FormData(e.currentTarget);
    const width = Number(form.get("width"));
    setError("");
    if (!isZone) {
      const opening = newOpening(
        room,
        kind === "window" ? "window" : "door",
        width,
        items,
      );
      if (!opening) {
        setError("이 너비로 넣을 자리가 없어요.");
        return;
      }
      update(
        { ...room, openings: [...room.openings, opening] },
        "opening:" + room.openings.length,
      );
    } else {
      const zone = newZone(
        room,
        String(form.get("label")).trim() || "통로",
        width,
        Number(form.get("depth")),
        items,
      );
      if (!zone) {
        setError("이만큼 비울 자리가 없어요.");
        return;
      }
      update(
        { ...room, zones: [...room.zones, zone] },
        "zone:" + room.zones.length,
      );
    }
    close();
  }
  return (
    <form
      aria-label="방 구조"
      noValidate
      onKeyDown={(e) => {
        if (open && e.key === "Escape" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          close();
        }
      }}
      onSubmit={submit}
      onChange={() => setError("")}
      className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-y py-1 text-sm sm:gap-x-2"
    >
      <h2 className="shrink-0 font-semibold text-primary max-sm:text-xs">
        문·창문·통로
        <span className="ml-1 font-normal text-muted-foreground">
          {count}개
        </span>
      </h2>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        aria-label="문·창문·통로 추가"
        onClick={() => (open ? close() : setOpen(true))}
        className="group grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-primary"
      >
        <span className="grid size-8 place-items-center rounded-full bg-primary/8 group-hover:bg-primary/15 group-aria-expanded:bg-primary group-aria-expanded:text-primary-foreground">
          <Plus
            size={18}
            className="group-aria-expanded:rotate-45"
            aria-hidden
          />
        </span>
      </button>
      <div id={panel} className={open ? "contents" : "hidden"}>
        {open && (
          <>
            <select
              autoFocus
              aria-label="구조 종류"
              name="type"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className={field + " cursor-pointer"}
              title={isZone ? undefined : "끌면 가까운 벽에 붙어요."}
            >
              <option value="door">문</option>
              <option value="window">창문</option>
              <option value="zone">통로</option>
            </select>
            {isZone && (
              <input
                name="label"
                aria-label="구역 이름"
                placeholder="통로 이름"
                maxLength={20}
                className={field + " w-32 max-sm:flex-1"}
              />
            )}
            <div
              className={
                "flex items-center gap-1.5 sm:gap-2 " +
                (isZone ? "max-sm:w-full" : "")
              }
            >
              <Field
                key={kind}
                compact={!isZone}
                name="width"
                label={isZone ? "가로" : "너비"}
                value={isZone ? 50 : 80}
              />
              {isZone && <Field name="depth" label="깊이" value={50} />}
              <BhButton
                type="submit"
                className="cursor-pointer rounded-full! min-h-11 shrink-0 px-3! text-sm"
              >
                {isZone
                  ? "비워 두기"
                  : kind === "door"
                    ? "문 추가"
                    : "창문 추가"}
              </BhButton>
            </div>
          </>
        )}
      </div>
      {room.openings.map((o, i) => (
        <button
          key={i}
          aria-pressed={selected === "opening:" + i}
          type="button"
          className={chip}
          onClick={() => {
            setError("");
            update({
              ...room,
              openings: room.openings.filter((_, j) => i !== j),
            });
          }}
        >
          <span className={chipContent}>
            {walls[o.wall]} 벽 · {o.type === "door" ? "문" : "창문"} {o.width}{" "}
            cm
            <X size={14} aria-hidden />
            <span className="sr-only">삭제</span>
          </span>
        </button>
      ))}
      {room.zones.map((z, i) => (
        <button
          key={i}
          aria-pressed={selected === "zone:" + i}
          type="button"
          className={chip}
          onClick={() => {
            setError("");
            update({
              ...room,
              zones: room.zones.filter((_, j) => i !== j),
            });
          }}
        >
          <span className={chipContent}>
            <span className="max-w-40 truncate" title={z.label}>
              {z.label}
            </span>
            <span className="shrink-0">
              · {z.width}×{z.depth} cm
            </span>
            <X size={14} aria-hidden />
            <span className="sr-only">삭제</span>
          </span>
        </button>
      ))}
      {undo}
      {error && (
        <p role="alert" className="w-full text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
