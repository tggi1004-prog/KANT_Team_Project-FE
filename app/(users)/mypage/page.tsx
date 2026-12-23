//임시

export default function Page() {
  return null;
}

// import Link from "next/link";
// import { redirect } from "next/navigation";
// import { getCurrentAccount } from "@/lib/auth";
// import { logout } from "@/app/(users)/login/action";
// import { ConfirmForm, NicknameForm } from "./_components/MemberForms";
// import { dateLabel } from "./shared";

// export default async function MyPage() {
//   // 인증 이메일과 프로필을 서버에서 함께 조회해 현재 회원의 정보만 표시한다.
//   const account = await getCurrentAccount();
//   // 토큰이 있어도 프로필이 없거나 탈퇴한 회원이면 로그인 화면으로 보낸다.
//   if (!account) redirect("/login");
//   const { member, email } = account;

//   return (
//     <>
//       <h1 className="text-3xl font-bold tracking-tight">내 정보</h1>
//       <dl className="mt-7 grid grid-cols-[5rem_1fr] gap-3 border-b border-stone-200 pb-6">
//         <dt className="text-stone-500">이메일</dt>
//         <dd className="break-all">{email ?? "등록된 이메일 없음"}</dd>
//         <dt className="text-stone-500">가입일</dt>
//         <dd>{dateLabel(member.created_at)}</dd>
//       </dl>
//       {/* 닉네임만 수정 폼에 전달하고 회원 ID는 서버 액션에서 다시 확인한다. */}
//       <NicknameForm nickname={member.nickname} />
//       <Link href="/mypage/orders" className="flex justify-between rounded-xl bg-teal-50 p-5 font-bold text-teal-900 hover:bg-teal-100">
//         주문 내역 보기 <span aria-hidden="true">→</span>
//       </Link>
//       <div className="flex items-end justify-between">
//         <form action={logout}><button className="py-2 text-sm font-semibold">로그아웃</button></form>
//         {/* 주문 번호를 전달하지 않으면 회원 탈퇴 확인창으로 동작한다. */}
//         <ConfirmForm />
//       </div>
//     </>
//   );
// }
