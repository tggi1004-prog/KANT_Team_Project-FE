import Link from "next/link";
import { io } from "next/cache";
import { getCurrentUser } from "@/lib/auth";

// 넓은 화면에서 관리자에게만 보이는 링크
export default async function AdminLink() {
  await io();
  const member = await getCurrentUser();
  if (member?.role !== "admin") return null;

  return (
    <Link
      href="/admin"
      className="hidden rounded-lg px-3 py-2 font-semibold text-secondary transition-colors hover:bg-muted sm:block"
    >
      npm 관리자 페이지
    </Link>
  );
}
