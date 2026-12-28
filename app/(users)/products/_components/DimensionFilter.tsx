import BhButton from "@/components/ui/common/BhButton";
import { useState } from "react";
import { axes, parseShelf, type Shelf } from "@/lib/dimensions";

const labels = { width: "가로", depth: "깊이", height: "높이" };

export default function DimensionFilter({
  shelf,
  apply,
}: {
  shelf?: Shelf;
  apply: (value: Shelf | undefined) => void;
}) {
  const [error, setError] = useState<{
    axis: (typeof axes)[number];
    message: string;
  }>();
  return (
    <form
      aria-label="치수 필터"
      className="space-y-4 p-2"
      noValidate
      onChange={() => setError(undefined)}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (shelf && axes.every((a) => !form.get(a)) && !form.has("gap")) {
          apply(undefined);
          return;
        }
        const size = parseShelf(
          Object.fromEntries(
            [...axes, "gap"].map((a) => [a, String(form.get(a) ?? "")]),
          ),
        );
        if (size) apply(size);
        else {
          const axis =
            axes.find(
              (a) =>
                !/^\d{1,4}(\.\d)?$/.test(String(form.get(a))) ||
                Number(form.get(a)) <= (form.has("gap") ? 1 : 0),
            ) ?? "width";
          const message = !form.get(axis)
            ? labels[axis] + "를 입력해 주세요."
            : form.has("gap") && Number(form.get(axis)) <= 1
              ? labels[axis] + "는 1 cm보다 크게 입력해 주세요."
              : labels[axis] + "는 0.1~9999.9 cm 범위로 입력해 주세요.";
          setError({ axis, message });
          event.currentTarget
            .querySelector<HTMLInputElement>("input[name=" + axis + "]")
            ?.focus();
        }
      }}
    >
      <h2 className="text-base font-bold">공간 치수 (cm)</h2>
      <div className="grid grid-cols-3 gap-2">
        {axes.map((axis) => (
          <label
            key={axis}
            className="min-w-0 text-xs font-medium text-muted-foreground"
          >
            {labels[axis]}
            <input
              className="mt-2 block h-11 w-full rounded-lg border aria-invalid:border-destructive bg-white/60 px-2 text-base font-medium text-foreground sm:text-sm"
              type="number"
              min="0.1"
              max="9999.9"
              step="0.1"
              inputMode="decimal"
              name={axis}
              defaultValue={shelf?.[axis]}
              aria-invalid={error?.axis === axis}
              aria-describedby={
                error?.axis === axis ? "dimension-error" : undefined
              }
              placeholder={{ width: "80", depth: "52", height: "54" }[axis]}
            />
          </label>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        가로와 깊이를 바꿔서도 검색해요.
      </p>
      {error && (
        <p
          id="dimension-error"
          role="alert"
          className="text-xs text-destructive"
        >
          {error.message}
        </p>
      )}
      <div className="space-y-2">
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="gap"
            value="1"
            defaultChecked={!!shelf?.gap}
            className="size-4 cursor-pointer accent-primary"
          />
          각 치수에서 1 cm 빼기
        </label>
        <BhButton
          type="submit"
          className="w-full min-h-11 cursor-pointer rounded-full"
        >
          맞는 상품 보기
        </BhButton>
      </div>
    </form>
  );
}
