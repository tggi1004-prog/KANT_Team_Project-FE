import { PACKAGE_LIMITS } from "@/lib/package-total";
import type { PackageInput, PackageResult } from "@/types/package";

function invalid(message: string): PackageResult<PackageInput> {
  return { ok: false, code: "invalid", message };
}

export function parsePackageInput(raw: unknown): PackageResult<PackageInput> {
  if (typeof raw !== "object" || raw === null) return invalid("입력값이 올바르지 않아요.");
  const { name, description, isOfficial, lines } = raw as Record<string, unknown>;

  if (typeof name !== "string" || !name.trim()) return invalid("패키지 이름을 입력해 주세요.");
  const trimmedName = name.trim();
  if (Array.from(trimmedName).length > PACKAGE_LIMITS.nameMax) {
    return invalid(`패키지 이름은 ${PACKAGE_LIMITS.nameMax}자 이내로 입력해 주세요.`);
  }

  const trimmedDescription = typeof description === "string" ? description.trim() : "";
  if (Array.from(trimmedDescription).length > PACKAGE_LIMITS.descriptionMax) {
    return invalid(`설명은 ${PACKAGE_LIMITS.descriptionMax}자 이내로 입력해 주세요.`);
  }

  if (!Array.isArray(lines) || lines.length === 0) return invalid("상품을 한 종류 이상 골라 주세요.");
  if (lines.length > PACKAGE_LIMITS.kindsMax) {
    return invalid(`상품은 ${PACKAGE_LIMITS.kindsMax}종까지 담을 수 있어요.`);
  }

  const seen = new Set<number>();
  const parsedLines: PackageInput["lines"] = [];
  for (const line of lines) {
    const { productId, quantity } = (line ?? {}) as Record<string, unknown>;
    if (!Number.isSafeInteger(productId) || (productId as number) <= 0) {
      return invalid("상품 정보가 올바르지 않아요.");
    }
    if (
      !Number.isInteger(quantity) ||
      (quantity as number) < PACKAGE_LIMITS.quantityMin ||
      (quantity as number) > PACKAGE_LIMITS.quantityMax
    ) {
      return invalid(`수량은 ${PACKAGE_LIMITS.quantityMin}~${PACKAGE_LIMITS.quantityMax}개로 골라 주세요.`);
    }
    if (seen.has(productId as number)) return invalid("같은 상품이 두 번 들어 있어요.");
    seen.add(productId as number);
    parsedLines.push({ productId: productId as number, quantity: quantity as number });
  }

  return {
    ok: true,
    data: {
      name: trimmedName,
      description: trimmedDescription,
      isOfficial: isOfficial === true,
      lines: parsedLines,
    },
  };
}
