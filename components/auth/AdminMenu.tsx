import Link from "next/link";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth";

// 로그인 정보를 읽으므로 사용처에서 Suspense로 감싸야 함
export default async function AdminMenu() {
  await io();
  const member = await getCurrentUser();
  if (member?.role !== "admin") return null;

  return (
    <Link
      href="/admin"
      className="rounded-lg px-2 py-2 text-secondary transition-colors hover:bg-muted sm:px-3 font-semibold"
    >
      관리자
    </Link>
  );
}
