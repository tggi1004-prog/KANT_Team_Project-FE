import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/common/BhButton";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <section className="relative h-72 overflow-hidden rounded-xl bg-muted sm:h-96">
        <Image
          src="/images/hero/home.webp"
          alt="방한칸 메인 이미지"
          fill
          priority
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover"
        />
      </section>
      <section className="mt-8 text-center">
        <h1>
          <Image
            src="/image/logo/logo.png"
            alt="방한칸 - 내 방 한 칸, 치수부터 예산까지"
            width={584}
            height={375}
            sizes="320px"
            className="mx-auto h-auto w-72 sm:w-80"
          />
        </h1>
      </section>
    </main>
  );
}
