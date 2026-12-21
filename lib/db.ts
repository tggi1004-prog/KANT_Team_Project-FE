import "server-only";
import { Pool, types } from "pg";
import { readFileSync } from "node:fs";

// numeric(1700)·bigint(20)는 pg가 문자열로 주므로 number로 바꿉니다(우리 값은 모두 2^53 이하).
types.setTypeParser(1700, (value) => Number(value));
types.setTypeParser(20, (value) => Number(value));

const connectionString = process.env.DATABASE_URL;
const caPath = process.env.DATABASE_SSL_CERT_PATH;

// Pool은 DB 연결을 재사용할 수 있는 객체
export const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: true, ca: readFileSync(caPath!, "utf-8") },
  max: 5,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (error) => console.error("DB Pool 오류: ", error.message));
