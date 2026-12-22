import Form from "next/form";

// 검색하면 /products?q=검색어 로 이동합니다.
export default function SearchBox({ defaultValue }: { defaultValue?: string }) {
  return (
    <Form action="/products" className="flex w-full gap-2">
      <input
        key={defaultValue}
        type="search"
        name="q"
        defaultValue={defaultValue}
        maxLength={50}
        aria-label="꿀템 검색어"
        placeholder="꿀템 이름을 검색해 보세요"
        className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-card px-4 text-sm"
      />
      <button
        type="submit"
        className="h-11 shrink-0 cursor-pointer rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
      >
        검색
      </button>
    </Form>
  );
}
