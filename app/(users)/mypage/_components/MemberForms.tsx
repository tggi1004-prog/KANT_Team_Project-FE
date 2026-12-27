"use client";

import { useActionState, useRef } from "react";
import { cancelOrder } from "../actions";

// 회원 탈퇴는 별도 비밀번호 확인 화면에서 처리한다.
export function ConfirmForm({ orderId }: { orderId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // 취소 결과를 안내하고 서버 응답을 기다리는 동안 같은 주문의 중복 제출을 막는다.
  const [message, action, pending] = useActionState(cancelOrder, "");
  return (
    <div className="mt-8 text-sm">
      <button
        type="button"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        className="py-2 text-muted-foreground underline underline-offset-4 hover:text-destructive"
      >
        {pending ? "처리 중…" : "주문 취소"}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-title"
        className="m-auto w-96 max-w-[92%] rounded-2xl bg-card p-6 text-foreground backdrop:bg-black/40"
      >
        <h2 id="confirm-title" className="text-xl font-bold">
          주문을 취소할까요?
        </h2>
        <p className="my-5 leading-6">이 주문에 포함된 모든 상품이 취소됩니다.</p>
        <form
          action={action}
          onSubmit={() => dialog.current?.close()}
          className="flex justify-end gap-4"
        >
          <input type="hidden" name="confirmed" value={orderId} />
          <button type="button" onClick={() => dialog.current?.close()}>
            돌아가기
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-destructive px-4 py-3 text-white"
          >
            주문 취소
          </button>
        </form>
      </dialog>
      <p role="status">{message}</p>
    </div>
  );
}
