"use server";

import { pool } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// 관리자 권한으로 회원 탈퇴 처리
export async function withdrawAdminMember(
  _prev: string,
  formData: FormData,
): Promise<string> {
  // 관리자 권한 확인
  const admin = await requireAdmin();

  // 탈퇴 대상 회원 ID 가져오기
  const memberId = formData.get("memberId");

  // 회원 ID 입력값 확인
  if (typeof memberId !== "string" || !memberId) {
    return "회원 정보를 확인할 수 없습니다.";
  }

  // UUID 형식 검증
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(memberId)) {
    return "잘못된 회원 ID입니다.";
  }

  // 관리자 본인 탈퇴 방지
  if (admin.id === memberId.toLowerCase()) {
    return "본인 계정은 탈퇴 처리할 수 없습니다.";
  }

  try {
    // 탈퇴 가능한 일반 회원만 잠근 후 탈퇴 처리
    // FOR UPDATE로 대상 행을 잠가 권한 확인과 탈퇴 처리 사이에 다른 요청이 회원 상태를 바꾸지 못하게 한다.
    const result = await pool.query<{ success: boolean }>(
      `WITH target AS MATERIALIZED (
        SELECT id
        FROM public.profiles
        WHERE id = $1
          AND role = 'user'
          AND deleted_at IS NULL
          AND id <> $2
        FOR UPDATE
      )
      SELECT public.soft_delete_account(id) AS success
      FROM target`,
      [memberId, admin.id],
    );

    // 존재하지 않거나 탈퇴할 수 없는 회원
    if (!result.rows[0]?.success) {
      return "탈퇴 처리할 수 없는 회원입니다.";
    }
  } catch {
    // DB 오류 발생 시 안내
    return "회원 탈퇴 처리 중 오류가 발생했습니다.";
  }

  // 회원 목록 및 상세 페이지 캐시 갱신
  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);

  // 회원 관리 목록으로 이동
  redirect("/admin/members");
}
