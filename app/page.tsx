import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/common/BhButton";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <section className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96">
        <Image
          src="/images/hero/home.webp"
          alt="자취 바구니 메인 이미지"
          fill
          priority
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover"
        />
      </section>
      <section className="mt-8 text-center">
        <h1 className="font-title text-3xl text-primary">자취 바구니</h1>
        <p className="mt-2 text-muted-foreground">
          예산 안에서 담는 자취방 꿀템 장바구니
        </p>
        <Link
          href="/products"
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          꿀템 보러가기
        </Link>
      </section>
    </main>
  );
}
