"use client";

import { useActionState, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { withdrawAdminMember } from "../actions";

// 부모 컴포넌트에서 전달받는 회원 ID
type Props = {
  memberId: string;
};

export default function WithdrawButton({ memberId }: Props) {
  // 탈퇴 확인창 표시 여부
  const [isOpen, setIsOpen] = useState(false);

  // 탈퇴 처리 결과 및 진행 상태 관리
  // 숨겨진 입력값도 사용자가 바꿀 수 있으므로 탈퇴 가능 여부는 서버에서 다시 확인한다.
  const [message, formAction, pending] = useActionState(
    withdrawAdminMember,
    "",
  );

  return (
    <section className="rounded-xl border border-destructive/30 bg-card p-5">
      {/* 회원 탈퇴 영역 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-lg text-destructive">회원 탈퇴</h2>

          <p className="mt-1 text-sm text-muted-foreground">
            해당 회원을 탈퇴 처리합니다.
          </p>
        </div>

        {/* 탈퇴 확인창 열기 */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          disabled={isOpen || pending}
          className="cursor-pointer rounded-lg bg-destructive px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          회원 탈퇴
        </button>
      </div>

      {/* 탈퇴 확인창 */}
      {isOpen && (
        <div className="mt-5 rounded-lg border border-destructive/30 bg-destructive/5 p-5">
          <div className="flex items-center gap-2 text-destructive">
            <TriangleAlert size={20} aria-hidden="true" />

            <h3 className="font-semibold">
              정말 해당 회원을 탈퇴 처리하시겠습니까?
            </h3>
          </div>

          <p className="mt-3 text-sm text-muted-foreground">
            탈퇴 시 닉네임이 변경되고 장바구니가 삭제됩니다. 기존 주문 내역은
            유지되며 탈퇴 처리는 되돌릴 수 없습니다.
          </p>

          {/* 회원 탈퇴 요청 */}
          <form action={formAction} className="mt-5">
            {/* 탈퇴 대상 회원 ID 전달 */}
            <input type="hidden" name="memberId" value={memberId} />

            {/* 탈퇴 실패 메시지 */}
            {message && (
              <p role="alert" className="mb-3 text-sm text-destructive">
                {message}
              </p>
            )}

            <div className="flex justify-end gap-3">
              {/* 탈퇴 취소 */}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={pending}
                className="cursor-pointer rounded-lg border border-border px-5 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
              >
                취소
              </button>

              {/* 탈퇴 최종 확인 */}
              <button
                type="submit"
                disabled={pending}
                className="cursor-pointer rounded-lg bg-destructive px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? "처리 중..." : "탈퇴 확인"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
