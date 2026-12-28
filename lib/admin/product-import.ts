import "server-only";
import { readSheet } from "read-excel-file/universal-single-thread";
import { parseCsv } from "@/lib/admin/csv";
import {
  FILE_NOT_SUPPORTED,
  FILE_TOO_LARGE,
  IMPORT_COLUMNS,
  MAX_FILE_BYTES,
  type ImportRow,
} from "@/lib/admin/import-format";
import {
  newBrandNotice,
  parseProductInput,
  type ProductField,
  type ProductInput,
} from "@/lib/admin/product-input";
import {
  findRegisteredKeys,
  listBrandNames,
  sourceKey,
} from "@/lib/admin/products";

const EXAMPLE_PREFIX = "(예시)";

/** 화면에 그대로 보여 줄 수 있는 오류 */
export class ImportFileError extends Error {}

async function readRows(file: File): Promise<string[][]> {
  if (file.size > MAX_FILE_BYTES) throw new ImportFileError(FILE_TOO_LARGE);
  const name = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (name.endsWith(".csv")) {
    try {
      return parseCsv(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
    } catch {
      // 엑셀에서 그냥 "CSV"로 저장하면 UTF-8이 아니라 한국어 Windows 방식(CP949)이 된다.
      return parseCsv(new TextDecoder("euc-kr").decode(buffer));
    }
  }
  if (name.endsWith(".xlsx")) {
    try {
      const rows = await readSheet(buffer);
      return rows.map((row) =>
        row.map((cell) => (cell === null ? "" : String(cell))),
      );
    } catch {
      throw new ImportFileError(
        "엑셀 파일을 읽을 수 없어요. 파일이 깨지지 않았는지 확인해 주세요.",
      );
    }
  }
  throw new ImportFileError(FILE_NOT_SUPPORTED);
}

/** 파일을 검사해 줄마다 결과를 만들고, 등록할 수 있는 상품을 모은다. DB에 저장하지는 않는다. */
export async function inspectImportFile(
  file: File,
): Promise<{ rows: ImportRow[]; inputs: ProductInput[] }> {
  const [header = [], ...body] = await readRows(file);
  const titles = header.map((title) => title.trim());
  const positions = IMPORT_COLUMNS.map(({ title }) => titles.indexOf(title));
  const missing = positions.indexOf(-1);
  if (missing !== -1) {
    throw new ImportFileError(
      `"${IMPORT_COLUMNS[missing].title}" 칸을 찾을 수 없어요. 양식의 칸 이름을 그대로 써 주세요.`,
    );
  }

  const lines = body
    .map((row, index) => ({
      line: index + 2, // 첫 줄은 칸 이름
      cells: positions.map((position) => (row[position] ?? "").trim()),
    }))
    .filter(
      ({ cells }) =>
        cells.some(Boolean) && !cells[0].startsWith(EXAMPLE_PREFIX),
    )
    .map(({ line, cells }) => ({
      line,
      cells,
      result: parseProductInput(
        Object.fromEntries(
          IMPORT_COLUMNS.map(({ field }, index) => [field, cells[index]]),
        ) as Record<ProductField, string>,
      ),
    }));
  if (lines.length === 0) {
    throw new ImportFileError(
      "등록할 상품이 없어요. 양식에 상품을 채워 주세요.",
    );
  }

  const [registered, brands] = await Promise.all([
    findRegisteredKeys(
      lines.flatMap(({ result }) => (result.ok ? [result.data] : [])),
    ),
    listBrandNames(),
  ]);

  const firstLines = new Map<string, number>(); // 파일 안에서 상품이 처음 나온 줄
  const inputs: ProductInput[] = [];
  const rows = lines.map(({ line, cells, result }): ImportRow => {
    const name = cells[0];
    if (!result.ok) {
      const detail = IMPORT_COLUMNS.flatMap(({ label, field }) => {
        const message = result.errors[field];
        if (!message) return [];
        return message.includes(label) ? message : `${label}: ${message}`;
      }).join(" / ");
      return { line, name, kind: "error", detail, cells };
    }

    const key = sourceKey(result.data);
    if (registered.has(key)) {
      return {
        line,
        name,
        kind: "duplicate",
        detail: "이미 등록된 상품이라 건너뛰어요",
        cells,
      };
    }
    const firstLine = firstLines.get(key);
    if (firstLine) {
      return {
        line,
        name,
        kind: "duplicate",
        detail: `${firstLine}번째 줄과 같은 상품이에요`,
        cells,
      };
    }
    firstLines.set(key, line);
    inputs.push(result.data);

    const notice = newBrandNotice(result.data.brand, result.data.store, brands);
    return { line, name, kind: notice ? "notice" : "ok", detail: notice ?? "" };
  });
  return { rows, inputs };
}
