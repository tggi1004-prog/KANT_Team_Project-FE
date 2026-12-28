"use client";
import {
  useState,
  useEffect,
  useRef,
  useId,
  type FormEvent,
  type ReactNode,
} from "react";
import BhButton from "@/components/ui/common/BhButton";
import { Maximize2, X, Pencil } from "lucide-react";
import Link from "next/link";
import LoginLink from "@/components/auth/LoginLink";
import { axes, parseShelf, type Size } from "@/lib/dimensions";
import type { ProductCard } from "@/types/product";
import { useCart } from "@/components/cart/CartProvider";
import { productsAt } from "./storage-data";

export const control =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/8 disabled:cursor-default disabled:opacity-40 aria-pressed:bg-primary/10 aria-pressed:font-bold";

export const segment =
  "min-h-11 flex-1 cursor-pointer whitespace-nowrap rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-primary aria-pressed:bg-card aria-pressed:font-bold aria-pressed:text-primary aria-pressed:shadow-sm";
export const rail = "flex items-center rounded-full bg-primary/8 p-1";
const all = "/products/storage-options";
const sources = { find: "검색 결과", cart: "장바구니", liked: "찜한 상품" };
type Source = keyof typeof sources;

export function useCatalog(source = all) {
  const { carts } = useCart();
  const [tab, change] = useState<Source>("find");
  const [catalog, setCatalog] = useState<ProductCard[]>();
  const [match, setMatch] = useState<{ url: string; items: ProductCard[] }>();
  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  const url =
    tab === "liked" ? all + "?liked=1" : tab === "find" ? source : all;
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function refresh() {
      try {
        const products = catalog ?? (await productsAt(all, signal));
        if (signal.aborted) return;
        if (!catalog) {
          setCatalog(products);
          setFailure("");
          return;
        }
        if (url !== all) {
          const items = await productsAt(url, signal);
          if (!signal.aborted) setMatch({ url, items });
        }
        if (!signal.aborted) setFailure("");
      } catch (error) {
        if (!signal.aborted)
          setFailure(error instanceof Error ? error.message : "error");
      }
    }
    refresh();
    const update = () => {
      if (tab === "liked") retry((i) => i + 1);
    };
    window.addEventListener("likes-changed", update);
    return () => {
      controller.abort();
      window.removeEventListener("likes-changed", update);
    };
  }, [url, attempt, tab, catalog]);
  const status =
    failure === "401" ? (
      <LoginLink className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">
        찜한 상품을 보려면 로그인
      </LoginLink>
    ) : failure ? (
      <p role="alert" className="text-sm">
        상품을 불러오지 못했어요.{" "}
        <button
          className="min-h-11 cursor-pointer underline"
          onClick={() => retry((i) => i + 1)}
        >
          다시 시도
        </button>
      </p>
    ) : !catalog || (url !== all && match?.url !== url) ? (
      <div
        role="status"
        className="my-3 rounded-2xl bg-primary/5 motion-safe:animate-pulse"
        style={{ height: catalog ? 144 : 384 }}
      >
        <span className="sr-only">상품을 불러오는 중…</span>
      </div>
    ) : null;
  const current = new Map(catalog?.map((product) => [product.id, product]));
  const products = status
    ? []
    : tab === "cart"
      ? carts.flatMap((c) => current.get(c.id) ?? [])
      : url === all
        ? catalog!
        : match!.items.flatMap((p) => current.get(p.id) ?? []);
  const tabs = (
    <div>
      <div className="flex border-b">
        {(Object.keys(sources) as Source[]).map((id) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => {
              if (tab !== id) {
                change(id);
                setFailure("");
              } else if (failure) retry((i) => i + 1);
            }}
            className="min-h-11 flex-1 cursor-pointer border-b-2 border-transparent text-sm text-muted-foreground aria-pressed:border-primary aria-pressed:font-semibold aria-pressed:text-primary"
          >
            {sources[id]}
            {id === "cart" && carts.length ? " " + carts.length + "종" : ""}
          </button>
        ))}
      </div>
      {status ??
        (!products.length && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {tab === "cart"
              ? "장바구니가 비어 있어요."
              : tab === "liked"
                ? "찜한 상품이 없어요."
                : "검색 조건에 맞는 상품이 없어요."}
            {tab === "find" ? (
              <Link className={control} href="/products">
                필터 다시 설정
              </Link>
            ) : (
              <button className={control} onClick={() => change("find")}>
                상품 찾기
              </button>
            )}
          </p>
        ))}
    </div>
  );
  return { catalog, products, tabs, status, tab, change };
}

const storagePresets = [
  ["옷장 아래", 80, 52, 54],
  ["주방 틈", 25, 55, 85],
  ["팬트리", 100, 45, 180],
] as const;
export function SizeControls({
  size,
  kind,
  resize,
}: {
  size: Size;
  kind: "storage" | "room";
  resize: (size: Size) => boolean;
}) {
  const [open, toggle] = useState(false);
  const [error, fail] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  const editLabel = kind === "room" ? "방 크기 입력" : "공간 크기 입력";
  const dimensions = axes.map((a) => size[a]).join(" × ") + " cm";
  function close() {
    fail("");
    toggle(false);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  function update(next: Size) {
    if (!resize(next)) {
      fail("현재 배치가 새 공간을 벗어나요. 먼저 상품이나 구조를 옮겨 주세요.");
      return;
    }
    close();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = parseShelf(
      Object.fromEntries(axes.map((a) => [a, String(form.get(a))])),
    );
    if (next) update(next);
    else {
      event.currentTarget
        .querySelector<HTMLInputElement>("input:invalid")
        ?.focus();
      fail("크기는 0.1~9999.9 cm 사이로 소수점 한 자리까지 입력해 주세요.");
    }
  }
  if (open) {
    return (
      <form
        aria-label={editLabel}
        noValidate
        onSubmit={submit}
        onChange={() => fail("")}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            close();
          }
        }}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <div className="grid min-h-12 w-full sm:min-w-96 sm:flex-1 max-w-xl grid-cols-[repeat(3,minmax(0,1fr))_auto_auto] items-center gap-1 sm:gap-2">
            {axes.map((axis, i) => (
              <label
                key={axis}
                className="flex h-11 min-w-0 flex-col justify-center rounded-xl border bg-card text-center text-xs text-muted-foreground focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
              >
                <span>
                  {["가로", "깊이", "높이"][i]}{" "}
                  <span className="max-[359px]:sr-only">(cm)</span>
                </span>
                <input
                  type="number"
                  name={axis}
                  defaultValue={size[axis]}
                  min={0.1}
                  max={9999.9}
                  step={0.1}
                  inputMode="decimal"
                  required
                  autoFocus={i === 0}
                  aria-describedby={error ? errorId : undefined}
                  className="w-full min-w-0 appearance-none text-center text-base font-medium tabular-nums text-foreground outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                />
              </label>
            ))}
            <BhButton
              type="submit"
              className="min-h-11 min-w-11 cursor-pointer rounded-full! px-2! sm:px-5!"
            >
              적용
            </BhButton>
            <BhButton
              variant="ghost"
              onClick={close}
              className="min-h-11 min-w-11 cursor-pointer rounded-full! px-2! sm:px-4!"
            >
              취소
            </BhButton>
          </div>
          {kind === "storage" && (
            <div className="flex items-center flex-wrap gap-1 text-sm text-muted-foreground">
              <span className="mr-1">예시:</span>
              {storagePresets.map(([name, width, depth, height]) => (
                <button
                  type="button"
                  key={name}
                  className={control + " bg-primary/5 max-sm:px-2!"}
                  onClick={() => update({ width, depth, height })}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        </div>
        {error && (
          <p
            className="mt-1 text-sm text-destructive"
            id={errorId}
            role="alert"
          >
            {error}
          </p>
        )}
      </form>
    );
  }
  return (
    <button
      type="button"
      className="group flex min-h-12 cursor-pointer flex-wrap items-center gap-x-1.5 rounded-xl text-left sm:gap-x-3"
      ref={trigger}
      aria-label={editLabel + ", " + dimensions}
      onClick={() => toggle(true)}
    >
      <strong className="tabular-nums text-sm sm:text-base">
        {dimensions}
      </strong>
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">
        <Pencil size={14} />
        {editLabel}
      </span>
    </button>
  );
}
const pill =
  "group inline-flex min-h-11 min-w-11 shrink-0 scroll-my-24 cursor-pointer items-center justify-center rounded-full disabled:cursor-default disabled:opacity-40";
export function AddOne({
  name,
  disabled,
  title = "1개 놓기",
  onClick,
}: {
  name: string;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={pill}
      disabled={disabled}
      title={title}
      aria-label={name + " 1개 놓기"}
      onClick={onClick}
    >
      <span className="grid h-8 min-w-10 sm:h-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground group-enabled:group-hover:bg-primary/85">
        +1
      </span>
    </button>
  );
}
export function OutlineAction({
  name,
  label,
  pressed,
  onClick,
}: {
  name: string;
  label: string;
  pressed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={pill}
      aria-label={name + " " + label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      <span className="grid h-8 place-items-center rounded-full border border-primary/50 sm:h-9 px-3 text-sm font-semibold text-primary group-hover:bg-primary/8 group-aria-pressed:border-primary group-aria-pressed:bg-primary/10">
        {label}
      </span>
    </button>
  );
}

export function PlacementToggle({
  editing,
  onChange,
}: {
  editing: boolean;
  onChange: (editing: boolean) => void;
}) {
  return (
    <button
      type="button"
      className={control + " bg-card/90 shadow-sm"}
      aria-pressed={editing}
      onClick={() => onChange(!editing)}
    >
      {editing ? "완료" : "직접 배치"}
    </button>
  );
}

export function Enlarge({
  children,
  tools,
}: {
  children: ReactNode;
  tools?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      document.body.style.overflow = overflow;
      el.close();
    };
  }, [open]);
  return (
    <>
      <button
        aria-label="크게 보기"
        title="크게 보기"
        className={control + " min-w-11 bg-card/90"}
        onClick={() => setOpen(true)}
      >
        <Maximize2 size={17} />
        <span className="hidden sm:inline">크게 보기</span>
      </button>
      <dialog
        ref={dialog}
        aria-label="3D 크게 보기"
        onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto h-[94dvh] max-h-none w-[96vw] max-w-none rounded-2xl bg-card p-3 text-foreground backdrop:bg-black/50"
      >
        {open && (
          <div className="flex h-full flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {tools}
              <button
                className={control + " ml-auto"}
                onClick={() => dialog.current?.close()}
              >
                <X size={16} />
                닫기
              </button>
            </div>
            <div className="min-h-60 flex-1">{children}</div>
          </div>
        )}
      </dialog>
    </>
  );
}
