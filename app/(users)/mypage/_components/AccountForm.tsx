"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useTransition } from "react";
import { Eye, EyeOff, LockKeyhole, TriangleAlert } from "lucide-react";
import type { verifyAccount } from "../account";
import type { AccountAction, Purpose } from "../account";

const input =
  "w-full rounded-lg border border-input bg-background px-3 py-3 text-sm focus:ring-2 focus:ring-ring";
const button =
  "cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";
const submit =
  "cursor-pointer rounded-lg bg-foreground px-5 py-2 text-sm font-semibold text-background disabled:cursor-not-allowed disabled:opacity-50";
const row = "grid items-center gap-3 border-b border-border py-5 sm:grid-cols-[7rem_1fr_auto]";
const reasons = ["원하는 상품이 없어요", "이사·자취를 마쳤어요", "사용하기 불편해요", "기타"];

function PasswordInput({
  label,
  name,
  fresh = false,
}: {
  label: string;
  name: string;
  fresh?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <label className="grid gap-2 text-sm font-medium">
        {label}
        <input
          type={visible ? "text" : "password"}
          name={name}
          required
          autoComplete={fresh ? "new-password" : "current-password"}
          className={input + " pr-12"}
          placeholder={fresh ? "8자 이상 입력해 주세요" : "비밀번호를 입력해 주세요"}
        />
      </label>
      <button
        type="button"
        aria-label={label + (visible ? " 숨기기" : " 보기")}
        onClick={() => setVisible(!visible)}
        className="absolute right-1 bottom-1 p-2.5 text-muted-foreground"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

type Props = {
  verifyAction: typeof verifyAccount;
  purpose: Purpose;
  nickname: string;
  email: string;
  joined: string;
};

export default function AccountForm({ verifyAction, purpose, nickname, email, joined }: Props) {
  // grant에는 재인증 후 호출할 서버 함수가 들어간다. 값이 없으면 비밀번호 확인 화면을 보여 준다.
  const [grant, setGrant] = useState<AccountAction | null>(null);
  // 닉네임과 비밀번호 중 선택한 항목만 편집한다. 이메일은 조회 전용이다.
  const [editing, setEditing] = useState<"nickname" | "password" | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [agreed, setAgreed] = useState(false);

  // Next.js가 이전 화면을 보관해도 다시 들어오면 비밀번호부터 확인한다.
  useLayoutEffect(() => {
    function lock() {
      setGrant(null);
      setEditing(null);
      setAgreed(false);
      setMessage("");
    }
    window.addEventListener("pagehide", lock);
    return () => {
      window.removeEventListener("pagehide", lock);
      lock();
    };
  }, []);

  function edit(field: typeof editing) {
    setEditing(field);
    setMessage("");
  }

  function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!grant) event.currentTarget.reset();
    // 탈퇴 사유는 팀 논의 전까지 화면에서만 선택할 수 있도록 전송 대상에서 뺀다.
    form.delete("reason");
    setMessage("");
    startTransition(async () => {
      if (!grant) {
        const result = await verifyAction(purpose, form);
        // React가 서버 함수를 상태 갱신 함수로 실행하지 않도록 한 번 감싸서 저장한다.
        if (result.action) setGrant(() => result.action);
        else setMessage(result.error ?? "다시 시도해 주세요.");
        return;
      }
      const result = await grant(form);
      // 확인 시간이 지났거나 비밀번호를 변경하면 기존 권한과 탈퇴 동의를 초기화한다.
      if (result.expired) {
        setGrant(null);
        setAgreed(false);
      }
      if (result.expired || result.success) setEditing(null);
      setMessage(result.error ?? result.success ?? "");
    });
  }

  const notice = (
    <p role="status" className="text-sm font-medium text-primary not-empty:mt-4">
      {message}
    </p>
  );

  if (!grant)
    return (
      <form method="post" onSubmit={send} className="mx-auto max-w-sm py-5 sm:py-10">
        <LockKeyhole size={30} className="mx-auto mb-4" aria-hidden />
        <h2 className="text-center text-xl font-bold">비밀번호 재확인</h2>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          개인정보 보호를 위해 현재 비밀번호를 입력해 주세요.
        </p>
        <p className="my-6 break-all rounded-lg bg-muted p-3 text-center text-sm">{email}</p>
        <PasswordInput label="비밀번호" name="password" />
        {notice}
        <button className={submit + " mt-5 w-full py-3"} disabled={pending}>
          {pending ? "확인 중…" : "확인"}
        </button>
      </form>
    );

  if (purpose === "withdraw")
    return (
      <form method="post" onSubmit={send}>
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <TriangleAlert aria-hidden />
          정말 탈퇴하시겠어요?
        </h2>
        <p className="mt-5 text-sm font-semibold">과제용 화면 예시</p>
        <ul className="my-3 list-disc space-y-2 rounded-lg border border-border bg-muted p-5 pl-9 text-sm">
          <li>저장한 예산 설정과 공유한 패키지 링크가 사라져요.</li>
          <li>삭제된 정보는 되돌릴 수 없어요.</li>
        </ul>
        <p className="mb-5 text-sm leading-relaxed">
          <strong>실제 처리 내용</strong> · 닉네임이 변경되고 DB 장바구니가 비워져요. 주문 기록은 남으며 탈퇴는 되돌릴 수 없어요.
        </p>
        {/* 팀 논의 전에는 탈퇴 사유를 저장하거나 서버에 보내지 않는다. */}
        <fieldset>
          <legend className="mb-3 font-semibold">떠나시는 이유 (선택)</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {reasons.map((reason) => (
              <label
                key={reason}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-sm has-checked:border-foreground"
              >
                <input type="radio" name="reason" value={reason} />
                {reason}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">선택한 사유는 저장되지 않아요.</p>
        </fieldset>
        <label className="my-6 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="confirmed"
            value="withdraw"
            required
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          안내 내용을 모두 확인했어요.
        </label>
        {notice}
        <div className="mt-4 flex justify-end gap-2 border-t border-border pt-5">
          <Link href="/mypage" className={button}>
            취소
          </Link>
          <button className={submit} disabled={pending || !agreed}>
            {pending ? "처리 중…" : "탈퇴하기"}
          </button>
        </div>
      </form>
    );

  return (
    <>
      {/* 변경을 선택한 한 항목만 폼으로 만들어 저장한다. */}
      <div className={row + " pt-0"}>
        <strong>닉네임</strong>
        <span className="wrap-anywhere">{nickname}</span>
        {editing !== "nickname" && (
          <button disabled={pending} onClick={() => edit("nickname")} className={button}>
            닉네임 변경
          </button>
        )}
        {editing === "nickname" && (
          <form method="post" onSubmit={send} className="grid gap-3 sm:col-span-3">
            <input type="hidden" name="field" value="nickname" />
            <input
              className={input}
              aria-label="새 닉네임"
              name="nickname"
              required
              placeholder="새 닉네임을 입력해 주세요"
            />
            <p className="text-xs text-muted-foreground">
              앞뒤 공백을 제외하고 1~20자로 입력해 주세요.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={button}
                disabled={pending}
                onClick={() => edit(null)}
              >
                취소
              </button>
              <button className={submit} disabled={pending}>
                {pending ? "저장 중…" : "저장"}
              </button>
            </div>
          </form>
        )}
      </div>
      <div className={row}>
        <strong>이메일</strong>
        <span className="break-all">{email}</span>
      </div>
      <div className={row}>
        <strong>가입일</strong>
        <span>{joined}</span>
      </div>
      {/* 팀 논의 후 회원 정보 저장 방식이 정해지면 활성화한다.
      <label className={row}>이름<input className={input} name="name" autoComplete="name" /></label>
      <label className={row}>휴대폰 번호<input className={input} name="phone" type="tel" autoComplete="tel" /></label>
      <label className={row}>기본 배송지<input className={input} name="address" autoComplete="street-address" />
        <button type="button" className={button}>주소 검색</button>
      </label>
      */}
      <div className={row + " border-0 pb-0"}>
        <strong>비밀번호</strong>
        <span>••••••••</span>
        {editing !== "password" && (
          <button disabled={pending} className={button} onClick={() => edit("password")}>
            비밀번호 변경
          </button>
        )}
        {editing === "password" && (
          <form method="post" onSubmit={send} className="grid gap-4 sm:col-span-3">
            <input type="hidden" name="field" value="password" />
            <PasswordInput name="current" label="현재 비밀번호" />
            <PasswordInput name="password" label="새 비밀번호" fresh />
            <PasswordInput name="confirm" label="새 비밀번호 확인" fresh />
            <div className="flex justify-end gap-2">
              <button
                className={button}
                type="button"
                disabled={pending}
                onClick={() => edit(null)}
              >
                취소
              </button>
              <button className={submit} disabled={pending}>
                {pending ? "변경 중…" : "비밀번호 변경"}
              </button>
            </div>
          </form>
        )}
      </div>
      {notice}
    </>
  );
}
