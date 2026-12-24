"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  parseProductInput,
  readSaleStatus,
  type ProductErrors,
} from "@/lib/admin/product-input";
import {
  deleteProduct,
  findRegisteredKeys,
  getAdminProduct,
  insertProducts,
  setSaleStatus,
  sourceKey,
  updateProduct,
  type DeleteResult,
} from "@/lib/admin/products";
import type { ImportRow } from "@/lib/admin/import-format";
import { ImportFileError, inspectImportFile } from "@/lib/admin/product-import";

// 서버 액션은 화면을 거치지 않고도 부를 수 있어서 함수마다 관리자인지 먼저 확인한다.

export type ActionResult = { ok: true } | { ok: false; message: string };

/** 홈, 목록, 상세, 패키지에 모두 나오는 정보라 전체 화면을 새로 읽게 한다. */
function refreshProducts() {
  revalidatePath("/", "layout");
}

function isProductId(id: unknown): id is number {
  return Number.isSafeInteger(id) && (id as number) > 0;
}

/** A-11 판매 상태 바꾸기 */
export async function setSaleStatusAction(id: number, status: string): Promise<ActionResult> {
  await requireAdmin();
  const nextStatus = readSaleStatus(status);
  if (!isProductId(id) || !nextStatus) return { ok: false, message: "입력값을 확인해 주세요." };
  try {
    if (!(await setSaleStatus(id, nextStatus))) {
      return { ok: false, message: "상품을 찾을 수 없어요. 새로고침해 주세요." };
    }
  } catch (error) {
    console.error("판매 상태 변경 실패:", error);
    return { ok: false, message: "상태를 바꾸지 못했어요. 다시 시도해 주세요." };
  }
  refreshProducts();
  return { ok: true };
}

// ---- A-10 등록, 수정, 삭제 ----

/** 저장하지 못했을 때만 돌려준다. 저장되면 상품 목록으로 이동한다. */
export type FormResult = { errors: ProductErrors; message: string };

const CHECK_INPUT = "입력값을 확인해 주세요.";
const SAVE_FAILED = "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
const DUPLICATED: ProductErrors = { source_url: "이미 등록된 상품이에요" };

export async function createProductAction(form: FormData): Promise<FormResult> {
  await requireAdmin();
  const status = readSaleStatus(form.get("sale_status"));
  const parsed = parseProductInput(Object.fromEntries(form));
  if (!parsed.ok) return { errors: parsed.errors, message: CHECK_INPUT };
  if (!status) return { errors: {}, message: CHECK_INPUT };

  try {
    const registered = await findRegisteredKeys([parsed.data]);
    if (registered.has(sourceKey(parsed.data))) return { errors: DUPLICATED, message: CHECK_INPUT };
    // 확인한 직후에 다른 관리자가 같은 상품을 등록하면 저장된 개수가 0이다.
    if ((await insertProducts([parsed.data], status)) === 0) {
      return { errors: DUPLICATED, message: CHECK_INPUT };
    }
  } catch (error) {
    console.error("상품 등록 실패:", error);
    return { errors: {}, message: SAVE_FAILED };
  }
  refreshProducts();
  redirect("/admin/products");
}

export async function updateProductAction(id: number, form: FormData): Promise<FormResult> {
  await requireAdmin();
  const status = readSaleStatus(form.get("sale_status"));
  if (!isProductId(id) || !status) return { errors: {}, message: CHECK_INPUT };

  try {
    const product = await getAdminProduct(id);
    if (!product) return { errors: {}, message: "이미 삭제된 상품이에요." };
    const parsed = parseProductInput(Object.fromEntries(form), {
      store: product.store,
      code: product.product_code,
      source_url: product.source_url,
    });
    if (!parsed.ok) return { errors: parsed.errors, message: CHECK_INPUT };
    // 재고 칸을 고치지 않았다면 그사이 주문으로 줄어든 재고를 덮어쓰지 않는다.
    const stockChanged = form.get("initial_stock") !== String(parsed.data.stock);
    if (!(await updateProduct(id, parsed.data, status, stockChanged))) {
      return { errors: {}, message: "이미 삭제된 상품이에요." };
    }
  } catch (error) {
    console.error("상품 수정 실패:", error);
    return { errors: {}, message: SAVE_FAILED };
  }
  refreshProducts();
  redirect("/admin/products");
}

/** 삭제하지 못한 이유를 돌려준다. 삭제되면 상품 목록으로 이동한다. */
export async function deleteProductAction(
  id: number,
): Promise<Exclude<DeleteResult, "deleted"> | "failed"> {
  await requireAdmin();
  if (!isProductId(id)) return "not_found";
  let result: DeleteResult;
  try {
    result = await deleteProduct(id);
  } catch (error) {
    console.error("상품 삭제 실패:", error);
    return "failed";
  }
  if (result !== "deleted") return result;
  refreshProducts();
  redirect("/admin/products");
}

// ---- A-10 파일 업로드 ----

export type ImportCheck = { ok: true; rows: ImportRow[] } | { ok: false; message: string };

function readFile(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || !file.name) throw new ImportFileError("파일을 골라 주세요.");
  return file;
}

/** 파일을 검사만 하고 저장하지 않는다. */
export async function checkImportAction(form: FormData): Promise<ImportCheck> {
  await requireAdmin();
  try {
    const { rows } = await inspectImportFile(readFile(form));
    return { ok: true, rows };
  } catch (error) {
    if (error instanceof ImportFileError) return { ok: false, message: error.message };
    console.error("상품 파일 검사 실패:", error);
    return { ok: false, message: "파일을 검사하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

/** 화면의 검사 결과를 믿지 않고 파일을 다시 검사한 뒤, 등록할 수 있는 상품만 저장한다. */
export async function importProductsAction(
  form: FormData,
): Promise<{ ok: true; saved: number; rows: ImportRow[] } | { ok: false; message: string }> {
  await requireAdmin();
  const status = readSaleStatus(form.get("sale_status"));
  if (!status) return { ok: false, message: CHECK_INPUT };
  let result;
  try {
    const { rows, inputs } = await inspectImportFile(readFile(form));
    const saved = inputs.length > 0 ? await insertProducts(inputs, status) : 0;
    result = { ok: true as const, saved, rows };
  } catch (error) {
    if (error instanceof ImportFileError) return { ok: false, message: error.message };
    console.error("상품 파일 등록 실패:", error);
    return {
      ok: false,
      message: "등록하지 못했어요. 저장된 상품은 없으니 다시 시도해 주세요.",
    };
  }
  refreshProducts();
  return result;
}
