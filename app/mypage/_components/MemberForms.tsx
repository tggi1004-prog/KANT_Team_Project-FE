"use client";

import { useActionState, useRef } from "react";
import { saveNickname, cancelOrder, withdraw } from "../actions";

export function NicknameForm({ nickname }: { nickname: string }) {
  const [message, action, pending] = useActionState(saveNickname, "");
  return (
    <form action={action} className="py-6">
      <label htmlFor="nickname" className="mb-3 block font-semibold">닉네임</label>
      <div className="flex gap-2">
        <input key={nickname} id="nickname" name="nickname" required
          autoComplete="nickname" defaultValue={nickname} aria-describedby="hint"
          className="min-w-0 flex-1 rounded-lg border border-stone-300 px-4 py-3 focus:outline-teal-700" />
        <button disabled={pending} className="rounded-lg bg-teal-800 px-5 font-bold text-white hover:bg-teal-900 disabled:opacity-50">
          {pending ? "저장 중" : "저장"}
        </button>
      </div>
      <p id="hint" className="mt-2 text-sm text-stone-600">앞뒤 공백을 제외하고 1~20자로 입력해 주세요.</p>
      <p role="status" className="mt-2 font-medium text-teal-900">{message}</p>
    </form>
  );
}

// 확인 버튼을 눌렀을 때만 서버에 요청한다. Esc로도 닫을 수 있다.
export function ConfirmForm({ orderId }: { orderId?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, action, pending] = useActionState(orderId ? cancelOrder : withdraw, "");
  const title = orderId ? "주문 취소" : "회원 탈퇴";
  return (
    <div className="mt-8 text-sm">
      <button type="button" disabled={pending} onClick={() => dialog.current?.showModal()}
        className="py-2 text-stone-600 underline underline-offset-4 hover:text-red-800">
        {pending ? "처리 중…" : title}
      </button>
      <dialog ref={dialog} aria-labelledby="confirm-title"
        className="m-auto w-96 max-w-[92%] rounded-2xl bg-white p-6 text-stone-900 backdrop:bg-black/40">
        <h2 id="confirm-title" className="text-xl font-bold">
          {orderId ? "주문을 취소할까요?" : "정말 탈퇴하시겠어요?"}
        </h2>
        <p className="my-5 leading-6">
          {orderId ? "이 주문에 포함된 모든 상품이 취소됩니다." :
            "장바구니가 비워지고 닉네임이 변경됩니다. 주문 기록은 남으며 탈퇴는 되돌릴 수 없습니다."}
        </p>
        <form action={action} onSubmit={() => dialog.current?.close()} className="flex justify-end gap-4">
          <input type="hidden" name="confirmed" value={orderId ?? "withdraw"} />
          <button type="button" onClick={() => dialog.current?.close()}>돌아가기</button>
          <button type="submit" disabled={pending} className="rounded-lg bg-red-700 px-4 py-3 text-white">{title}</button>
        </form>
      </dialog>
      <p role="status">{message}</p>
    </div>
  );
}
