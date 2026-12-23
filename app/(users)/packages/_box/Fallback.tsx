export function BoxFallback() {
  return <p className="py-20 text-center text-sm text-muted-foreground">상자를 가져오는 중…</p>;
}

export function BoxMain({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-32 pt-8 sm:px-8 sm:pt-12">{children}</main>;
}
