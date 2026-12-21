import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth";
import { logout } from "@/app/login/action";
import { ConfirmForm, NicknameForm } from "./_components/MemberForms";
import { dateLabel } from "./shared";

export default async function MyPage() {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  const { member, email } = account;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">내 정보</h1>
      <dl className="mt-7 grid grid-cols-[5rem_1fr] gap-3 border-b border-stone-200 pb-6">
        <dt className="text-stone-500">이메일</dt>
        <dd className="break-all">{email ?? "등록된 이메일 없음"}</dd>
        <dt className="text-stone-500">가입일</dt>
        <dd>{dateLabel(member.created_at)}</dd>
      </dl>
      <NicknameForm nickname={member.nickname} />
      <Link href="/mypage/orders" className="flex justify-between rounded-xl bg-teal-50 p-5 font-bold text-teal-900 hover:bg-teal-100">
        주문 내역 보기 <span aria-hidden="true">→</span>
      </Link>
      <div className="flex items-end justify-between">
        <form action={logout}><button className="py-2 text-sm font-semibold">로그아웃</button></form>
        <ConfirmForm />
      </div>
    </>
  );
}
