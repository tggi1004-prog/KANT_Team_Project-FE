import Image from "next/image";

export default function LoadingPage() {
  return (
    <div className="grid flex-1 place-items-center bg-background px-6 py-16 text-center text-foreground">
      <div
        role="status"
        className="flex w-full max-w-120 flex-col items-center gap-5"
      >
        <Image
          src="/images/illustrations/loading.webp"
          alt=""
          width={1254}
          height={1254}
          sizes="144px"
          loading="eager"
          className="h-auto w-36 max-w-full animate-[loading-gift_1.8s_ease-in-out_infinite] motion-reduce:animate-none"
        />
      </div>
    </div>
  );
}
