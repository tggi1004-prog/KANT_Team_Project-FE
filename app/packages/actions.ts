"use server";

import { revalidatePath } from "next/cache";
import { parsePackageInput } from "@/lib/package-input";
import {
  getPackageViewer,
  insertPackage,
  removePackage,
  replacePackage,
  setPackageLike,
} from "@/lib/package-queries";
import type { PackageResult } from "@/types/package";

const LOGIN_REQUIRED = { ok: false, code: "unauthenticated", message: "로그인이 필요해요." } as const;
const OFFICIAL_FORBIDDEN = {
  ok: false,
  code: "forbidden",
  message: "공식 추천은 관리자만 등록할 수 있어요.",
} as const;

function refreshPackages<T>(result: PackageResult<T>) {
  if (result.ok) revalidatePath("/packages", "layout");
  return result;
}

export async function createPackageAction(input: unknown): Promise<PackageResult<{ id: string }>> {
  const viewer = await getPackageViewer();
  if (!viewer) return LOGIN_REQUIRED;
  const parsed = parsePackageInput(input);
  if (!parsed.ok) return parsed;
  if (parsed.data.isOfficial && !viewer.isAdmin) return OFFICIAL_FORBIDDEN;
  return refreshPackages(await insertPackage(viewer.id, parsed.data));
}

export async function updatePackageAction(
  id: string,
  input: unknown,
): Promise<PackageResult<{ id: string }>> {
  const viewer = await getPackageViewer();
  if (!viewer) return LOGIN_REQUIRED;
  const parsed = parsePackageInput(input);
  if (!parsed.ok) return parsed;
  if (parsed.data.isOfficial && !viewer.isAdmin) return OFFICIAL_FORBIDDEN;
  return refreshPackages(await replacePackage(viewer.id, String(id), parsed.data));
}

export async function deletePackageAction(id: string): Promise<PackageResult<null>> {
  const viewer = await getPackageViewer();
  if (!viewer) return LOGIN_REQUIRED;
  return refreshPackages(await removePackage(viewer, String(id)));
}

export async function setPackageLikeAction(
  id: string,
  liked: boolean,
): Promise<PackageResult<{ liked: boolean; likeCount: number }>> {
  const viewer = await getPackageViewer();
  if (!viewer) return LOGIN_REQUIRED;
  return refreshPackages(await setPackageLike(viewer.id, String(id), liked === true));
}
