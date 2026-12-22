import Image from "next/image";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="grid flex-1 place-items-center bg-background px-6 py-16 text-center text-foreground">
      <div className="flex w-full max-w-120 flex-col items-center gap-5">
        <Image
          src="/images/illustrations/not-found.webp"
          alt=""
          width={1254}
          height={1254}
          sizes="256px"
          loading="eager"
          className="h-auto w-64 max-w-full"
        />

        <div className="space-y-2">
          <p className="text-sm font-semibold text-primary">404</p>
          <h1 className="font-title text-3xl font-bold">
            찾으시는 페이지가 없어요
          </h1>
        </div>

        <p>
          주소가 바뀌었거나 존재하지 않는 페이지예요. 방한칸에서 필요한
          생활용품을 찾아보세요.
        </p>

        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link
            href="/"
            className="rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            홈으로 돌아가기
          </Link>
          <Link
            href="/products"
            className="rounded-md border border-primary px-5 py-3 font-semibold text-primary hover:bg-primary/10"
          >
            상품 둘러보기
          </Link>
        </div>
      </div>
    </main>
  );
}
