import "server-only"; // 서버 전용 선언, 안전장치
import postgres from "postgres"; // postgresql 연결
import { readFileSync } from "fs"; // 인증서 파일 읽기

// 접속주소 비밀번호 꺼내기
const databaseUrl = process.env.DATABASE_URL;

// 환경변수 누락검사, 값이 없으면 에러
if (!databaseUrl) {
  throw new Error("DATABASE_URL이 없습니다. .env.local을 확인하세요.");
}

const certPath = process.env.DATABASE_SSL_CERT_PATH;
if (!certPath) {
  throw new Error(
    "DATABASE_SSL_CERT_PATH가 없습니다. .env.local을 확인하세요.",
  );
}

// 인증서 파일 읽어서 ssl 설정에 넣기
const ca = readFileSync(certPath, "utf8");

const globalForDb = globalThis as unknown as {
  sql?: ReturnType<typeof postgres>;
};

const sql =
  globalForDb.sql ??
  postgres(databaseUrl, {
    ssl: { ca, rejectUnauthorized: true }, // ssl 연결
    max: 5, //동시에 연결 최대 5개 설정 (기본10개)
    connect_timeout: 10, // 연결에 10초 넘게 걸리면 실패
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.sql = sql;
}

export { sql };
