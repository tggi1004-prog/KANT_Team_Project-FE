import "server-only";
import { io } from "next/cache";
import type { PoolClient } from "pg";
import { getCurrentUser } from "@/lib/auth";
import { pool } from "@/lib/db";
import { unavailableReason, UNAVAILABLE_LABELS } from "@/lib/package-total";
import type {
  PackageInput,
  PackageListOptions,
  PackageProduct,
  PackageResult,
  PackageView,
} from "@/types/package";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PRODUCT_COLUMNS =
  "id, store, brand, name, category, price, stock, sale_status, image_url, width_cm, depth_cm, height_cm, rating, review_count, tags";

const VIEW_SELECT = `
  SELECT p.id, p.name, p.description, p.is_official, p.user_id, p.created_at, p.updated_at,
         CASE WHEN pr.deleted_at IS NULL THEN pr.nickname ELSE '탈퇴한 회원' END AS author_nickname,
         (SELECT count(*)::int FROM public.likes l WHERE l.package_id = p.id) AS like_count,
         EXISTS (SELECT 1 FROM public.likes l WHERE l.package_id = p.id AND l.user_id = $1::uuid) AS liked_by_me,
         COALESCE((
           SELECT json_agg(json_build_object(
                    'quantity', pi.quantity,
                    'product', json_build_object(
                      'id', pd.id, 'store', pd.store, 'brand', pd.brand, 'name', pd.name,
                      'category', pd.category, 'price', pd.price, 'stock', pd.stock,
                      'sale_status', pd.sale_status, 'image_url', pd.image_url,
                      'width_cm', pd.width_cm, 'depth_cm', pd.depth_cm, 'height_cm', pd.height_cm,
                      'rating', pd.rating, 'review_count', pd.review_count, 'tags', pd.tags))
                  ORDER BY pd.category, pd.id)
             FROM public.package_items pi
             JOIN public.products pd ON pd.id = pi.product_id
            WHERE pi.package_id = p.id
         ), '[]') AS lines
    FROM public.packages p
    JOIN public.profiles pr ON pr.id = p.user_id`;

type ViewRow = {
  id: string;
  name: string;
  description: string;
  is_official: boolean;
  user_id: string;
  created_at: Date;
  updated_at: Date;
  author_nickname: string;
  like_count: number;
  liked_by_me: boolean;
  lines: PackageView["lines"];
};

function toView(row: ViewRow, viewerId: string | null): PackageView {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isOfficial: row.is_official,
    authorId: row.user_id,
    authorNickname: row.author_nickname,
    likeCount: row.like_count,
    likedByMe: row.liked_by_me,
    isMine: viewerId !== null && viewerId === row.user_id,
    lines: row.lines,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getPackageViewer(): Promise<{ id: string; isAdmin: boolean } | null> {
  await io();
  const member = await getCurrentUser();
  return member ? { id: member.id, isAdmin: member.role === "admin" } : null;
}

export async function listPackages(
  options: PackageListOptions,
  viewerId: string | null,
): Promise<PackageView[]> {
  const orderBy =
    !options.official && options.sort === "popular"
      ? "like_count DESC, p.created_at DESC, p.id DESC"
      : "p.created_at DESC, p.id DESC";
  const { rows } = await pool.query<ViewRow>(
    `${VIEW_SELECT}
      WHERE p.is_public AND p.is_official = $2
      ORDER BY ${orderBy}`,
    [viewerId, options.official],
  );
  return rows.map((row) => toView(row, viewerId));
}

/** 홈에 보여 줄 4개: 공식 패키지 먼저, 그다음 최신순. 지금 살 수 있는 상품이 하나도 없는 패키지는 뺀다. */
export async function listHomePackages(): Promise<PackageView[]> {
  // 살 수 있는 상품의 기준은 lib/package-total.ts의 unavailableReason과 같아야 한다.
  const { rows } = await pool.query<ViewRow>(
    `${VIEW_SELECT}
      WHERE p.is_public AND EXISTS (
              SELECT 1 FROM public.package_items pi
                JOIN public.products pd ON pd.id = pi.product_id
               WHERE pi.package_id = p.id AND pd.sale_status = 'on_sale' AND pd.stock > 0)
      ORDER BY p.is_official DESC, p.created_at DESC, p.id DESC
      LIMIT 4`,
    [null],
  );
  return rows.map((row) => toView(row, null));
}

export async function getPackage(id: string, viewerId: string | null): Promise<PackageView | null> {
  if (!UUID.test(id)) return null;
  const { rows } = await pool.query<ViewRow>(
    `${VIEW_SELECT}
      WHERE p.id = $2 AND (p.is_public OR p.user_id = $1::uuid)`,
    [viewerId, id],
  );
  return rows[0] ? toView(rows[0], viewerId) : null;
}

export async function listPackageProducts(): Promise<PackageProduct[]> {
  const { rows } = await pool.query<PackageProduct>(
    `SELECT ${PRODUCT_COLUMNS} FROM public.products
      WHERE sale_status = 'on_sale'
      ORDER BY category, id`,
  );
  return rows;
}

async function checkProducts(
  client: PoolClient,
  lines: PackageInput["lines"],
): Promise<PackageResult<null>> {
  const ids = lines.map((line) => line.productId);
  const { rows } = await client.query<Pick<PackageProduct, "id" | "name" | "stock" | "sale_status">>(
    "SELECT id, name, stock, sale_status FROM public.products WHERE id = ANY($1::bigint[])",
    [ids],
  );
  if (rows.length !== ids.length) {
    return { ok: false, code: "invalid", message: "없는 상품이 들어 있어요." };
  }
  const blocked = rows.filter((row) => unavailableReason(row));
  if (blocked.length > 0) {
    const names = blocked.map((row) => `${row.name}(${UNAVAILABLE_LABELS[unavailableReason(row)!]})`);
    return {
      ok: false,
      code: "unavailable",
      message: `지금 담을 수 없는 상품이 있어요: ${names.join(", ")}`,
    };
  }
  return { ok: true, data: null };
}

async function insertItems(client: PoolClient, packageId: string, lines: PackageInput["lines"]) {
  await client.query(
    `INSERT INTO public.package_items (package_id, product_id, quantity)
     SELECT $1, item.product_id, item.quantity
       FROM unnest($2::bigint[], $3::int[]) AS item(product_id, quantity)`,
    [packageId, lines.map((line) => line.productId), lines.map((line) => line.quantity)],
  );
}

async function inTransaction<T>(work: (client: PoolClient) => Promise<PackageResult<T>>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query(result.ok ? "COMMIT" : "ROLLBACK");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function insertPackage(
  userId: string,
  input: PackageInput,
): Promise<PackageResult<{ id: string }>> {
  return inTransaction(async (client) => {
    const check = await checkProducts(client, input.lines);
    if (!check.ok) return check;
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO public.packages (user_id, name, description, is_official, is_public)
       VALUES ($1, $2, $3, $4, true)
       RETURNING id`,
      [userId, input.name, input.description, input.isOfficial],
    );
    await insertItems(client, rows[0].id, input.lines);
    return { ok: true, data: { id: rows[0].id } };
  });
}

export async function replacePackage(
  userId: string,
  id: string,
  input: PackageInput,
): Promise<PackageResult<{ id: string }>> {
  if (!UUID.test(id)) return { ok: false, code: "not_found", message: "패키지를 찾을 수 없어요." };
  return inTransaction(async (client) => {
    const { rows } = await client.query<{ user_id: string }>(
      "SELECT user_id FROM public.packages WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!rows[0]) return { ok: false, code: "not_found", message: "패키지를 찾을 수 없어요." };
    if (rows[0].user_id !== userId) {
      return { ok: false, code: "forbidden", message: "작성자만 수정할 수 있어요." };
    }
    const check = await checkProducts(client, input.lines);
    if (!check.ok) return check;
    await client.query(
      `UPDATE public.packages
          SET name = $2, description = $3, is_official = $4, updated_at = now()
        WHERE id = $1`,
      [id, input.name, input.description, input.isOfficial],
    );
    await client.query("DELETE FROM public.package_items WHERE package_id = $1", [id]);
    await insertItems(client, id, input.lines);
    return { ok: true, data: { id } };
  });
}

export async function removePackage(
  actor: { id: string; isAdmin: boolean },
  id: string,
): Promise<PackageResult<null>> {
  if (!UUID.test(id)) return { ok: false, code: "not_found", message: "패키지를 찾을 수 없어요." };
  return inTransaction(async (client) => {
    const { rows } = await client.query<{ user_id: string }>(
      "SELECT user_id FROM public.packages WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!rows[0]) return { ok: false, code: "not_found", message: "이미 삭제된 패키지예요." };
    if (rows[0].user_id !== actor.id && !actor.isAdmin) {
      return { ok: false, code: "forbidden", message: "작성자나 관리자만 삭제할 수 있어요." };
    }
    await client.query("DELETE FROM public.packages WHERE id = $1", [id]);
    return { ok: true, data: null };
  });
}

export async function setPackageLike(
  userId: string,
  packageId: string,
  liked: boolean,
): Promise<PackageResult<{ liked: boolean; likeCount: number }>> {
  if (!UUID.test(packageId)) return { ok: false, code: "not_found", message: "패키지를 찾을 수 없어요." };
  return inTransaction(async (client) => {
    const visible = await client.query(
      "SELECT 1 FROM public.packages WHERE id = $1 AND (is_public OR user_id = $2) FOR SHARE",
      [packageId, userId],
    );
    if (visible.rowCount === 0) return { ok: false, code: "not_found", message: "패키지를 찾을 수 없어요." };
    if (liked) {
      await client.query(
        "INSERT INTO public.likes (user_id, package_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [userId, packageId],
      );
    } else {
      await client.query("DELETE FROM public.likes WHERE user_id = $1 AND package_id = $2", [userId, packageId]);
    }
    const { rows } = await client.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM public.likes WHERE package_id = $1",
      [packageId],
    );
    return { ok: true, data: { liked, likeCount: rows[0].count } };
  });
}

export async function listLikedPackages(viewerId: string): Promise<PackageView[]> {
  const { rows } = await pool.query<ViewRow>(
    `${VIEW_SELECT}
      JOIN public.likes ml ON ml.package_id = p.id AND ml.user_id = $1::uuid
      WHERE p.is_public OR p.user_id = $1::uuid
      ORDER BY ml.created_at DESC, p.id DESC`,
    [viewerId],
  );
  return rows.map((row) => toView(row, viewerId));
}
