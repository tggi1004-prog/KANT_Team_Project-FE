// A-10 파일 업로드에서 화면과 서버가 함께 쓰는 값. 양식 파일은 public/templates/products.csv
import type { ProductField } from "@/lib/admin/product-input";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const FILE_TOO_LARGE = "파일은 4MB까지 올릴 수 있어요. 파일을 나눠서 올려 주세요.";
export const FILE_NOT_SUPPORTED = "CSV나 엑셀(.xlsx) 파일만 올릴 수 있어요.";

/** 양식의 칸 이름과 순서 */
export const IMPORT_COLUMNS: { title: string; label: string; field: ProductField }[] = [
  { title: "상품명(필수)", label: "상품명", field: "name" },
  { title: "카테고리(필수)", label: "카테고리", field: "category" },
  { title: "가격(필수)", label: "가격", field: "price" },
  { title: "재고(필수)", label: "재고", field: "stock" },
  { title: "출처 링크(필수)", label: "출처 링크", field: "source_url" },
  { title: "브랜드", label: "브랜드", field: "brand" },
  { title: "가로(cm)", label: "가로", field: "width_cm" },
  { title: "깊이(cm)", label: "깊이", field: "depth_cm" },
  { title: "높이(cm)", label: "높이", field: "height_cm" },
  { title: "이미지 주소", label: "이미지 주소", field: "image_url" },
  { title: "설명", label: "설명", field: "description" },
];

/** ok: 등록 가능, notice: 등록 가능하지만 확인 필요, duplicate·error: 등록하지 않음 */
export type ImportRowKind = "ok" | "notice" | "duplicate" | "error";

export type ImportRow = {
  /** 엑셀에서 보이는 줄 번호 */
  line: number;
  name: string;
  kind: ImportRowKind;
  detail: string;
  /** 걸러진 줄의 원래 값(양식 칸 순서). 오류 파일을 만들 때 쓴다. */
  cells?: string[];
};
