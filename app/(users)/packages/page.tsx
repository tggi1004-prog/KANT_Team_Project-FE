import { Suspense } from "react";
import { getPackageViewer, listPackages } from "@/lib/package-queries";
import { BoxFallback, BoxMain } from "./_box/Fallback";
import { ListView } from "./_box/ListView";
import { parseSort } from "./_box/model";

export const metadata = { title: "추천 패키지" };

async function List({ searchParams }: { searchParams: PageProps<"/packages">["searchParams"] }) {
  const sort = parseSort((await searchParams).sort);
  const viewer = await getPackageViewer();
  const [official, users] = await Promise.all([
    listPackages({ official: true }, viewer?.id ?? null),
    listPackages({ official: false, sort }, viewer?.id ?? null),
  ]);
  return <ListView official={official} users={users} sort={sort} viewer={viewer} />;
}

export default function PackagesPage({ searchParams }: PageProps<"/packages">) {
  return (
    <BoxMain>
      <Suspense fallback={<BoxFallback />}>
        <List searchParams={searchParams} />
      </Suspense>
    </BoxMain>
  );
}
