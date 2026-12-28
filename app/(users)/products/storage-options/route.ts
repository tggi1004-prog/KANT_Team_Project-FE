import { getCurrentUser } from "@/lib/auth";
import { storageProducts } from "@/lib/products";
import { productFilters } from "../filters";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const ids = params.get("ids")?.split(",").map(Number);
  if (
    ids &&
    (ids.length > 120 || ids.some((id) => !Number.isSafeInteger(id) || id < 1))
  ) {
    return new Response(null, { status: 400 });
  }
  const likes = params.get("liked") === "1";
  const user = likes ? await getCurrentUser() : null;
  if (likes && !user) return new Response(null, { status: 401 });
  const filters = productFilters(
    Object.fromEntries(
      [...new Set(params.keys())].map((key) => {
        const values = params.getAll(key);
        return [key, values.length === 1 ? values[0] : values];
      }),
    ),
  );
  if (filters.invalid) return new Response(null, { status: 400 });
  const products = await storageProducts(filters, ids, user?.id);
  return Response.json(products, { headers: { "Cache-Control": "no-store" } });
}
