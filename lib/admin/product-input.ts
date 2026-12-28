// 상품 입력값 검사. 한 개 등록과 파일 업로드가 같은 규칙을 쓴다.
// DB를 부르지 않는 순수 함수라 서버와 클라이언트 양쪽에서 쓸 수 있다.
import type { ProductCategory, SaleStatus, Store } from "@/types/db";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  storage: "수납",
  kitchen: "주방",
  "bath-cleaning": "욕실·청소",
  lighting: "조명",
  furniture: "가구",
  living: "생활",
  fabric: "패브릭",
};
export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ProductCategory[];

export const STORE_LABELS: Record<Store, string> = {
  daiso: "다이소",
  ikea: "이케아",
  kurly: "컬리",
  ohouse: "오늘의집",
  netpx: "넷피엑스",
  muji: "무인양품",
  coupang: "쿠팡",
};

// next.config.ts의 images.remotePatterns와 같아야 한다. 다르면 고객 화면에서 이미지 오류가 난다.
const IMAGE_HOSTS = [
  "cdn.daisomall.co.kr",
  "www.ikea.com",
  "3p-image.kurly.com",
  "prs.ohousecdn.com",
  "img.netpx.co.kr",
  "product.mujikorea.co.kr",
  "thumbnail.coupangcdn.com",
];

const INT_MAX = 2_147_483_647; // DB int 최댓값
const DIMENSION_MAX = 99_999.9; // DB numeric(6,1) 최댓값

// ---- 출처 링크 ----

export type SourceInfo = { store: Store; code: string };

type StoreRule = { store: Store; domain: string; read: (url: URL) => string | undefined };

const STORE_RULES: StoreRule[] = [
  { store: "daiso", domain: "daisomall.co.kr", read: (url) => url.searchParams.get("pdNo") ?? undefined },
  { store: "ikea", domain: "ikea.com", read: (url) => /-s?(\d{8})\/?$/i.exec(url.pathname)?.[1] },
  { store: "kurly", domain: "kurly.com", read: (url) => /\/goods\/(\d+)\/?$/.exec(url.pathname)?.[1] },
  { store: "ohouse", domain: "ohou.se", read: (url) => /\/goods\/(\d+)\/?$/.exec(url.pathname)?.[1] },
  { store: "netpx", domain: "netpx.co.kr", read: (url) => /\/detail\/(\d+)(\/|$)/.exec(url.pathname)?.[1] },
  { store: "muji", domain: "mujikorea.co.kr", read: (url) => /\/products\/view\/(\d+)\/?$/.exec(url.pathname)?.[1] },
  { store: "coupang", domain: "coupang.com", read: (url) => /\/vp\/products\/(\d+)\/?$/.exec(url.pathname)?.[1] },
];

function parseHttpUrl(text: string) {
  if (!URL.canParse(text)) return null;
  const url = new URL(text);
  return url.protocol === "https:" || url.protocol === "http:" ? url : null;
}

/** 출처 링크에서 판매처와 상품 코드를 읽는다. 읽을 수 없으면 null */
export function readSourceUrl(text: string): SourceInfo | null {
  const url = parseHttpUrl(text.trim());
  if (!url) return null;
  const rule = STORE_RULES.find(
    ({ domain }) => url.hostname === domain || url.hostname.endsWith(`.${domain}`),
  );
  const number = rule?.read(url);
  if (!rule || !number || !/^\d{1,20}$/.test(number)) return null;
  // 이케아 코드는 기존 데이터처럼 702.628.28 형식으로 저장한다.
  const code =
    rule.store === "ikea" ? number.replace(/^(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3") : number;
  return { store: rule.store, code };
}

// ---- 입력값 ----

/** 화면의 입력 칸 이름이자 오류를 붙일 자리 */
export type ProductField =
  | "name"
  | "source_url"
  | "brand"
  | "category"
  | "price"
  | "stock"
  | "width_cm"
  | "depth_cm"
  | "height_cm"
  | "image_url"
  | "description";

export type ProductErrors = Partial<Record<ProductField, string>>;

export type ProductInput = SourceInfo & {
  name: string;
  source_url: string;
  brand: string | null;
  category: ProductCategory;
  price: number;
  stock: number;
  width_cm: number | null;
  depth_cm: number | null;
  height_cm: number | null;
  image_url: string | null;
  description: string;
};

/** 기존 데이터 중에는 링크 속 번호와 코드가 다른 상품이 있어, 수정할 때 원래 링크를 함께 넘긴다. */
type CurrentSource = SourceInfo & { source_url: string };

function readSource(text: string, current?: CurrentSource): SourceInfo | string {
  if (!text) return "출처 링크를 입력해 주세요";
  // 링크를 바꾸지 않았다면 저장된 판매처와 코드를 그대로 쓴다.
  if (current && text === current.source_url) return { store: current.store, code: current.code };

  const source = readSourceUrl(text);
  if (!source) return "출처 링크에서 상품 번호를 찾을 수 없어요";
  if (!current) return source;

  const before = readSourceUrl(current.source_url);
  const sameProduct =
    source.store === current.store && (source.code === current.code || source.code === before?.code);
  if (!sameProduct) return "다른 상품의 링크예요. 다른 상품은 새로 등록해 주세요";
  return { store: current.store, code: current.code };
}

function readInteger(text: string, label: string): number | string {
  if (!text) return `${label} 비어 있어요`;
  if (!/^(\d+|\d{1,3}(,\d{3})+)$/.test(text)) return "0 이상의 정수로 입력해 주세요";
  const value = Number(text.replaceAll(",", ""));
  return value <= INT_MAX ? value : "숫자가 너무 커요";
}

function readDimension(text: string): number | null | string {
  if (!text) return null;
  if (!/^\d+(\.\d)?$/.test(text) || Number(text) <= 0) {
    return "0보다 큰 숫자로, 소수는 첫째 자리까지 입력해 주세요";
  }
  return Number(text) <= DIMENSION_MAX ? Number(text) : "숫자가 너무 커요";
}

/** "욕실청소", "욕실/청소", "욕실·청소"를 모두 같은 값으로 본다. */
function readCategory(text: string): ProductCategory | undefined {
  const plain = (value: string) => value.replace(/[\s·/,]/g, "");
  return CATEGORIES.find((key) => key === text || plain(CATEGORY_LABELS[key]) === plain(text));
}

export type ParseResult =
  | { ok: true; data: ProductInput }
  | { ok: false; errors: ProductErrors };

export function parseProductInput(
  raw: Partial<Record<ProductField, unknown>>,
  current?: CurrentSource,
): ParseResult {
  // \0은 Postgres text에 저장할 수 없어서 미리 뺀다.
  const text = (field: ProductField) => {
    const value = raw[field];
    return typeof value === "string" ? value.replaceAll("\0", "").trim() : "";
  };
  const errors: ProductErrors = {};
  /** 문자열이면 오류 문구라서 errors에 적고, 아니면 값을 돌려준다. */
  function take<T>(field: ProductField, result: T | string): T | undefined {
    if (typeof result !== "string") return result;
    errors[field] = result;
    return undefined;
  }

  const name = text("name");
  if (!name) errors.name = "상품명을 입력해 주세요";

  const source = take("source_url", readSource(text("source_url"), current));

  const categoryText = text("category");
  const category = readCategory(categoryText);
  if (!categoryText) errors.category = "카테고리를 골라 주세요";
  else if (!category) errors.category = `카테고리 "${categoryText}"은(는) 없는 값이에요`;

  // 브랜드 비교 화면의 주소가 브랜드를 쉼표로 나누기 때문에 이름에는 쓸 수 없다.
  const brand = text("brand");
  if (brand.includes(",")) errors.brand = "브랜드 이름에는 쉼표를 쓸 수 없어요";

  const price = take("price", readInteger(text("price"), "가격이"));
  const stock = take("stock", readInteger(text("stock"), "재고가"));
  const width = take("width_cm", readDimension(text("width_cm")));
  const depth = take("depth_cm", readDimension(text("depth_cm")));
  const height = take("height_cm", readDimension(text("height_cm")));

  const imageUrl = text("image_url");
  const image = parseHttpUrl(imageUrl);
  if (imageUrl && (image?.protocol !== "https:" || image.port || !IMAGE_HOSTS.includes(image.hostname))) {
    errors.image_url = "판매처 7곳의 이미지 주소(https://)만 쓸 수 있어요";
  }

  if (Object.keys(errors).length > 0 || !source || !category) return { ok: false, errors };
  return {
    ok: true,
    data: {
      ...source,
      name,
      source_url: text("source_url"),
      brand: brand || null,
      category,
      price: price!,
      stock: stock!,
      width_cm: width ?? null,
      depth_cm: depth ?? null,
      height_cm: height ?? null,
      image_url: imageUrl || null,
      description: text("description"),
    },
  };
}

export function readSaleStatus(value: unknown): SaleStatus | null {
  return value === "on_sale" || value === "hidden" ? value : null;
}

// ---- 브랜드 표기 ----

/** 처음 쓰는 브랜드면 안내 문구를, 이미 있는 브랜드거나 비어 있으면 null을 돌려준다. */
export function newBrandNotice(brand: string | null, store: Store | undefined, brands: string[]) {
  if (!brand || brands.includes(brand)) return null;
  const plain = (value: string) => value.replace(/\s/g, "").toLowerCase();
  const similar =
    brands.find((item) => plain(item) === plain(brand)) ??
    // "IKEA"처럼 판매처와 브랜드가 같은 곳은 한글 표기를 알려 준다.
    (store && plain(store) === plain(brand)
      ? brands.find((item) => item === STORE_LABELS[store])
      : undefined);
  return similar
    ? `"${brand}"은(는) 새 브랜드예요. "${similar}"이(가) 아닌지 확인해 주세요`
    : `"${brand}"은(는) 새 브랜드예요. 표기가 맞는지 확인해 주세요`;
}
