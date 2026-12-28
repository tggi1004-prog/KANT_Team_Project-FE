"use client";
import { useMemo } from "react";
import { usableSize, type Shelf } from "@/lib/dimensions";
import { measured } from "@/lib/storage-layout";
import StorageEditor from "./StorageEditor";
import { useCatalog } from "./PlannerControls";

const example = { width: 80, depth: 52, height: 54 };
export default function StoragePlanner({
  source,
  shelf,
}: {
  source: string;
  shelf?: Shelf;
}) {
  const { catalog, products, tabs, status, change, tab } = useCatalog(source);
  const all = useMemo(() => measured(catalog ?? []), [catalog]);
  if (!catalog) return status;
  return (
    <StorageEditor
      start={usableSize(shelf ?? example)}
      catalog={all}
      products={products}
      tab={tab}
      tabs={tabs}
      find={() => change("find")}
    />
  );
}
