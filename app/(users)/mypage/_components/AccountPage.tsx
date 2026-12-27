import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth";
import { verifyAccount, type Purpose } from "../account";
import { dateLabel } from "../shared";
import AccountForm from "./AccountForm";

export default function AccountPage({ purpose }: { purpose: Purpose }) {
  return (
    <>
      <h1 className="mb-6 font-title text-2xl">
        {purpose === "profile" ? "내 정보 수정" : "회원 탈퇴"}
      </h1>
      <Suspense fallback={<p role="status">회원 정보를 불러오는 중…</p>}>
        <AccountContent purpose={purpose} />
      </Suspense>
    </>
  );
}

// 인증과 회원 조회를 제목 아래의 Suspense 안에서 실행해 메뉴 전환이 지연되지 않게 한다.
async function AccountContent({ purpose }: { purpose: Purpose }) {
  await io();
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  // 닉네임과 가입일은 회원 프로필에서, 읽기 전용 이메일은 Supabase 인증 계정에서 가져온다.
  const { member, email } = account;
  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-8">
      <AccountForm
        key={member.id + purpose}
        purpose={purpose}
        verifyAction={verifyAccount}
        nickname={member.nickname}
        email={email ?? "등록된 이메일 없음"}
        joined={dateLabel(member.created_at)}
      />
    </div>
  );
}
