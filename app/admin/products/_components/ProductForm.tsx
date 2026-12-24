"use client";

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  newBrandNotice,
  readSourceUrl,
  STORE_LABELS,
  type ProductErrors,
  type ProductField,
} from "@/lib/admin/product-input";
import type { EditableProduct } from "@/lib/admin/products";
import { cn } from "@/lib/utils";
import { createProductAction, updateProductAction } from "../actions";
import { DeleteProductButton } from "./DeleteProductButton";

type Props = { brands: string[]; product?: EditableProduct };

const controlClass =
  "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive";

const OPTIONAL_FIELDS: ProductField[] = [
  "width_cm",
  "depth_cm",
  "height_cm",
  "image_url",
  "description",
];

/** A-10 등록과 수정이 함께 쓰는 입력 화면. product가 있으면 수정이다. */
export function ProductForm(props: Props) {
  // 다른 화면에 다녀와도 입력값이 남아 있으므로, 링크로 다시 들어오면 새로 시작하게 한다.
  const { bfcacheId } = useRouter();
  return <Fields key={bfcacheId} {...props} />;
}

function Fields({ brands, product }: Props) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const focusError = useRef(false);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [sourceUrl, setSourceUrl] = useState(product?.source_url ?? "");
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [showOptional, setShowOptional] = useState(Boolean(product));

  const source = readSourceUrl(sourceUrl);
  const brandNotice = newBrandNotice(brand.trim(), product?.store ?? source?.store, brands);

  // 저장에 실패했을 때만 잘못된 첫 번째 칸으로 이동한다. 입력 중에는 옮기지 않는다.
  useEffect(() => {
    if (!focusError.current) return;
    focusError.current = false;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function save(form: FormData) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = product
          ? await updateProductAction(product.id, form)
          : await createProductAction(form);
        // 저장되면 목록으로 이동하므로 결과가 없다.
        if (!result) return;
        focusError.current = true;
        setErrors(result.errors);
        setMessage(result.message);
        if (OPTIONAL_FIELDS.some((field) => result.errors[field])) setShowOptional(true);
      } catch {
        setMessage("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    });
  }

  /** 고친 칸의 오류 안내를 지운다. 새 값은 저장할 때 다시 검사한다. */
  function clearError(name: string) {
    if (!(name in errors)) return;
    const rest = { ...errors };
    delete rest[name as ProductField];
    setErrors(rest);
    if (Object.keys(rest).length === 0) setMessage("");
  }

  /** 입력 칸에 공통으로 넣는 값 */
  const control = (name: ProductField) => ({
    id: `${formId}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${formId}-${name}-error` : undefined,
    className: controlClass,
  });
  const field = (name: ProductField, label: string, children: ReactNode, full = false) => (
    <div className={cn("flex flex-col gap-1.5", full && "col-span-2")}>
      <label htmlFor={`${formId}-${name}`} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {errors[name] && (
        <p id={`${formId}-${name}-error`} className="text-sm text-destructive">
          {errors[name]}
        </p>
      )}
    </div>
  );
  const dimension = (name: "width_cm" | "depth_cm" | "height_cm", label: string) =>
    field(
      name,
      label,
      <input
        {...control(name)}
        inputMode="decimal"
        autoComplete="off"
        defaultValue={product?.[name] ?? ""}
      />,
    );

  return (
    // onSubmit으로 보내면 저장에 실패해도 입력한 값이 지워지지 않는다.
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
      onChange={(event) => clearError((event.target as unknown as HTMLInputElement).name)}
      className="flex max-w-3xl flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border bg-card p-6">
        {field(
          "name",
          "상품명 *",
          <input {...control("name")} autoComplete="off" defaultValue={product?.name} />,
          true,
        )}

        {field(
          "source_url",
          "출처 링크 *",
          <>
            <input
              {...control("source_url")}
              type="url"
              autoComplete="off"
              placeholder="https://"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
            />
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {product
                ? `${STORE_LABELS[product.store]} · 상품 코드 ${product.product_code} (바꿀 수 없어요)`
                : source
                  ? `자동으로 읽은 값: ${STORE_LABELS[source.store]} · 상품 코드 ${source.code}`
                  : "링크를 넣으면 판매처와 상품 코드를 자동으로 읽어요"}
            </p>
          </>,
          true,
        )}

        {field(
          "brand",
          "브랜드",
          <>
            <input
              {...control("brand")}
              list={`${formId}-brands`}
              autoComplete="off"
              placeholder="브랜드 검색"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
            />
            <datalist id={`${formId}-brands`}>
              {brands.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {brandNotice && <p className="text-sm text-muted-foreground">{brandNotice}</p>}
          </>,
        )}

        {field(
          "category",
          "카테고리 *",
          <select {...control("category")} defaultValue={product?.category ?? ""}>
            <option value="" disabled>
              선택해 주세요
            </option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>,
        )}

        {field(
          "price",
          "가격(원) *",
          <input
            {...control("price")}
            inputMode="numeric"
            autoComplete="off"
            defaultValue={product?.price}
          />,
        )}
        {field(
          "stock",
          "재고(개) *",
          <input
            {...control("stock")}
            inputMode="numeric"
            autoComplete="off"
            defaultValue={product?.stock}
          />,
        )}
        {product && <input type="hidden" name="initial_stock" value={product.stock} />}

        <details
          open={showOptional}
          onToggle={(event) => setShowOptional(event.currentTarget.open)}
          className="col-span-2 border-t pt-4"
        >
          <summary className="cursor-pointer text-sm font-medium">추가 정보 (선택)</summary>
          <div className="mt-4 grid grid-cols-3 gap-x-4 gap-y-5">
            {dimension("width_cm", "가로(cm)")}
            {dimension("depth_cm", "깊이(cm)")}
            {dimension("height_cm", "높이(cm)")}
            <div className="col-span-3 flex flex-col gap-5">
              {field(
                "image_url",
                "이미지 주소",
                <input
                  {...control("image_url")}
                  type="url"
                  autoComplete="off"
                  placeholder="https://"
                  defaultValue={product?.image_url ?? ""}
                />,
              )}
              {field(
                "description",
                "설명",
                <textarea
                  {...control("description")}
                  className={cn(controlClass, "h-24 py-2")}
                  defaultValue={product?.description}
                />,
              )}
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-sm font-medium">판매 상태</legend>
                <SaleStatusOptions defaultValue={product?.sale_status} />
                {product && product.packageCount > 0 && (
                  <p className="text-sm text-muted-foreground">
                    패키지 {product.packageCount}개에 들어 있어요. 숨기면 패키지 합계에서 빠져요.
                  </p>
                )}
              </fieldset>
            </div>
          </div>
        </details>
      </div>

      <p role="alert" className="text-sm text-destructive empty:hidden">
        {message}
      </p>
      <div className="flex gap-2">
        <Link href="/admin/products" className={cn(buttonVariants({ variant: "outline" }))}>
          취소
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "저장 중…" : "저장"}
        </Button>
        {product && (
          <div className="ml-auto">
            <DeleteProductButton
              id={product.id}
              name={product.name}
              status={product.sale_status}
              packageCount={product.packageCount}
            />
          </div>
        )}
      </div>
    </form>
  );
}

/** 판매중 / 숨김 고르기 */
export function SaleStatusOptions({ defaultValue = "on_sale" }: { defaultValue?: string }) {
  return (
    <div className="flex gap-5 text-sm">
      {[
        ["on_sale", "판매중"],
        ["hidden", "숨김"],
      ].map(([value, label]) => (
        <label key={value} className="flex cursor-pointer items-center gap-2">
          <input
            type="radio"
            name="sale_status"
            value={value}
            defaultChecked={value === defaultValue}
            className="accent-primary"
          />
          {label}
        </label>
      ))}
    </div>
  );
}
