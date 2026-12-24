import "server-only";
import { Pool, types } from "pg";
import { readFileSync } from "node:fs";
import path from "node:path";

// numeric(1700)·bigint(20)는 pg가 문자열로 주므로 number로 바꿉니다(우리 값은 모두 2^53 이하).
types.setTypeParser(1700, (value) => Number(value));
types.setTypeParser(20, (value) => Number(value));

<<<<<<< HEAD
const connectionString = process.env.DATABASE_URL;
=======
// DATABASE_URL을 Transaction pooler(6543)로 바꾸지 않고 Session pooler(5432) 연결 한도를 피하려고 둔 임시 우회
function toTransactionPooler(url: string | undefined) {
  if (!process.env.VERCEL || !url || !URL.canParse(url)) return url;
  const parsed = new URL(url);
  if (
    !parsed.hostname.endsWith(".pooler.supabase.com") ||
    parsed.port !== "5432"
  )
    return url;
  parsed.port = "6543";
  return parsed.toString();
}

const connectionString = toTransactionPooler(process.env.DATABASE_URL);
>>>>>>> origin/main
// 경로를 코드에 적어 둬야 Next.js가 CA 인증서를 배포에 포함합니다.
// outputFileTracingIncludes는 proxy.ts 번들에 적용되지 않습니다.
const caPath =
  process.env.DATABASE_SSL_CERT_PATH ??
  path.join(process.cwd(), "certs", "supabase-ca.crt");

// Pool은 DB 연결을 재사용할 수 있는 객체
export const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: true, ca: readFileSync(caPath, "utf-8") },
  max: 5,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => console.error("DB Pool 오류: ", error.message));
