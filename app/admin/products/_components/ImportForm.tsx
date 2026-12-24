"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toCsv } from "@/lib/admin/csv";
import {
  FILE_NOT_SUPPORTED,
  FILE_TOO_LARGE,
  IMPORT_COLUMNS,
  MAX_FILE_BYTES,
  type ImportRow,
  type ImportRowKind,
} from "@/lib/admin/import-format";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { checkImportAction, importProductsAction } from "../actions";
import { SaleStatusOptions } from "./ProductForm";

/** 한 화면에 그리는 줄 수. 나머지는 오류 파일로 확인한다. */
const MAX_VISIBLE_ROWS = 200;

type Step =
  | { name: "upload" }
  | { name: "check"; rows: ImportRow[] }
  | { name: "done"; saved: number; rows: ImportRow[] };

/** A-10 파일 업로드: 파일 고르기 → 검사 결과 확인 → 등록 */
export function ImportForm() {
  // 링크로 다시 들어오면 처음 단계부터 시작한다.
  const { bfcacheId } = useRouter();
  return <ImportSteps key={bfcacheId} />;
}

function ImportSteps() {
  const [step, setStep] = useState<Step>({ name: "upload" });
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("on_sale");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // 다음 단계 화면과 진행 표시가 한 번에 바뀌게 한다. 따로 바뀌면 "등록하는 중…"이 잠깐 보인다.
  const goTo = (next: Step) => startTransition(() => setStep(next));

  function chooseFile(next: File | undefined) {
    if (!next) return;
    const error = !/\.(csv|xlsx)$/i.test(next.name)
      ? FILE_NOT_SUPPORTED
      : next.size > MAX_FILE_BYTES
        ? FILE_TOO_LARGE
        : "";
    setFile(error ? null : next);
    setMessage(error);
  }

  function send(work: (form: FormData) => Promise<string | undefined>, failed: string) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    form.set("sale_status", status);
    setMessage("");
    startTransition(async () => {
      try {
        setMessage((await work(form)) ?? "");
      } catch {
        // 고른 뒤에 파일을 고치면 브라우저가 파일을 다시 읽지 못해 여기로 온다.
        setMessage(failed);
      }
    });
  }

  const check = () =>
    send(async (form) => {
      const result = await checkImportAction(form);
      if (!result.ok) return result.message;
      goTo({ name: "check", rows: result.rows });
    }, "파일을 보내지 못했어요. 파일을 다시 골라 주세요.");

  const register = () =>
    send(async (form) => {
      const result = await importProductsAction(form);
      if (!result.ok) return result.message;
      goTo({ name: "done", saved: result.saved, rows: result.rows });
    }, "등록 결과를 확인하지 못했어요. 상품 목록을 확인한 뒤 다시 시도해 주세요.");

  const alert = (
    <p role="alert" className="text-sm text-destructive empty:hidden">
      {message}
    </p>
  );

  if (step.name === "done") return <DoneStep saved={step.saved} rows={step.rows} />;
  if (step.name === "check") {
    return (
      <CheckStep
        fileName={file?.name ?? ""}
        rows={step.rows}
        pending={pending}
        alert={alert}
        onBack={() => {
          setStep({ name: "upload" });
          setFile(null);
          setMessage("");
        }}
        onRegister={register}
      />
    );
  }

  return (
    <>
      <Link
        href="/admin/products/new"
        className="w-fit text-sm text-muted-foreground hover:underline"
      >
        ‹ 상품 등록
      </Link>
      <h1 className="font-title text-2xl text-foreground">파일 업로드</h1>
      <form
        className="flex max-w-3xl flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          check();
        }}
      >
        <section className="rounded-xl border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">1. 파일 올리기</h2>
            <p className="text-sm text-muted-foreground">
              양식이 없나요?{" "}
              <a href="/templates/products.csv" download className="text-foreground underline">
                양식 다운로드
              </a>
            </p>
          </div>
          <DropZone file={file} onFile={chooseFile} />
        </section>
        <fieldset
          className="rounded-xl border bg-card p-6"
          onChange={(event) => setStatus((event.target as unknown as HTMLInputElement).value)}
        >
          <legend className="float-left mb-3 w-full font-medium">2. 등록한 뒤 상태</legend>
          <div className="clear-both">
            <SaleStatusOptions defaultValue={status} />
          </div>
        </fieldset>
        {alert}
        <div className="flex gap-2">
          <Link href="/admin/products" className={cn(buttonVariants({ variant: "outline" }))}>
            취소
          </Link>
          <Button type="submit" disabled={!file || pending}>
            {pending ? "검사하는 중…" : "파일 검사하기"}
          </Button>
        </div>
      </form>
    </>
  );
}

function DropZone({ file, onFile }: { file: File | null; onFile: (file?: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        onFile(event.dataTransfer.files[0]);
      }}
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border border-dashed px-4 py-10 text-sm text-muted-foreground",
        dragging && "border-primary bg-muted",
      )}
    >
      <p aria-live="polite" className={cn(file && "font-medium text-foreground")}>
        {file ? file.name : "파일을 여기에 끌어다 놓거나"}
      </p>
      <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
        {file ? "다른 파일 고르기" : "파일 고르기"}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        aria-label="상품 파일"
        className="hidden"
        onChange={(event) => {
          onFile(event.target.files?.[0]);
          event.target.value = ""; // 같은 파일을 고쳐서 다시 골라도 알아차리게 한다
        }}
      />
      <p>.csv, .xlsx · 개수 제한 없음 · 4MB까지</p>
    </div>
  );
}

const KIND_LABELS: Record<ImportRowKind, string> = {
  ok: "등록 가능",
  notice: "확인",
  duplicate: "중복",
  error: "오류",
};
const KIND_STYLES: Record<ImportRowKind, string> = {
  ok: "border-border text-foreground",
  notice: "border-border text-foreground",
  duplicate: "bg-muted text-muted-foreground",
  error: "bg-destructive/10 text-destructive",
};

const isRejected = (row: ImportRow) => row.kind === "error" || row.kind === "duplicate";

function count(rows: ImportRow[], kind: ImportRowKind) {
  return rows.filter((row) => row.kind === kind).length;
}

function CheckStep({
  fileName,
  rows,
  pending,
  alert,
  onBack,
  onRegister,
}: {
  fileName: string;
  rows: ImportRow[];
  pending: boolean;
  alert: React.ReactNode;
  onBack: () => void;
  onRegister: () => void;
}) {
  const problems = rows.filter((row) => row.kind !== "ok");
  const available = rows.filter((row) => !isRejected(row));
  const allAvailable = available.length === rows.length;
  const [tab, setTab] = useState<"problems" | "available">(
    problems.length > 0 ? "problems" : "available",
  );
  const shown = tab === "problems" ? problems : available;

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        disabled={pending}
        className="w-fit cursor-pointer text-sm text-muted-foreground hover:underline"
      >
        ‹ 파일 다시 고르기
      </button>
      <div>
        <h1 className="font-title text-2xl text-foreground">등록 전 확인</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {fileName} · {formatNumber(rows.length)}개
        </p>
      </div>
      {allAvailable && (
        <p className="font-medium">{formatNumber(rows.length)}개 모두 등록할 수 있어요</p>
      )}

      <div className="flex gap-2" role="group" aria-label="보여 줄 줄">
        {problems.length > 0 && (
          <Button
            size="sm"
            variant={tab === "problems" ? "default" : "outline"}
            aria-pressed={tab === "problems"}
            onClick={() => setTab("problems")}
          >
            문제 있는 줄 {formatNumber(problems.length)}
          </Button>
        )}
        <Button
          size="sm"
          variant={tab === "available" ? "default" : "outline"}
          aria-pressed={tab === "available"}
          onClick={() => setTab("available")}
        >
          등록 가능 {formatNumber(available.length)}
        </Button>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 text-right">줄</TableHead>
              <TableHead>상품</TableHead>
              <TableHead>결과</TableHead>
              <TableHead>내용</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.slice(0, MAX_VISIBLE_ROWS).map((row) => (
              <TableRow key={row.line}>
                <TableCell className="text-right tabular-nums">{row.line}</TableCell>
                <TableCell className="max-w-72 truncate" title={row.name}>
                  {row.name || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={KIND_STYLES[row.kind]}>{KIND_LABELS[row.kind]}</Badge>
                </TableCell>
                <TableCell className="whitespace-normal">{row.detail}</TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  등록할 수 있는 상품이 없어요
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {shown.length > MAX_VISIBLE_ROWS && (
        <p className="text-sm text-muted-foreground">
          앞의 {MAX_VISIBLE_ROWS}개만 보여 줘요. 이 밖에 {formatNumber(shown.length - MAX_VISIBLE_ROWS)}
          개가 더 있어요.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        오류 {count(rows, "error")} · 중복 {count(rows, "duplicate")} · 확인 {count(rows, "notice")}{" "}
        (확인은 등록 가능에 포함돼요)
      </p>

      {alert}
      <div className="flex gap-2">
        <RejectedFileButton rows={rows} />
        <Link
          href="/admin/products"
          className={cn(buttonVariants({ variant: "outline" }), "ml-auto")}
        >
          취소
        </Link>
        <Button disabled={pending || available.length === 0} onClick={onRegister}>
          {pending
            ? "등록하는 중…"
            : `${formatNumber(available.length)}개 ${allAvailable ? "모두 " : ""}등록하기`}
        </Button>
      </div>
    </>
  );
}

function DoneStep({ saved, rows }: { saved: number; rows: ImportRow[] }) {
  const errors = count(rows, "error");
  // 저장하는 사이에 다른 관리자가 먼저 등록한 상품도 중복으로 센다.
  const duplicates = rows.length - errors - saved;
  return (
    <div className="flex max-w-xl flex-col gap-4 rounded-xl border bg-card p-6">
      <h1 className="font-title text-2xl text-foreground">
        상품 {formatNumber(saved)}개를 등록했어요
      </h1>
      {duplicates + errors > 0 && (
        <p className="text-sm text-muted-foreground">
          중복 {formatNumber(duplicates)}개와 오류 {formatNumber(errors)}개는 등록하지 않았어요.
        </p>
      )}
      <div className="flex gap-2">
        <RejectedFileButton rows={rows} />
        <Link href="/admin/products" className={cn(buttonVariants())}>
          상품 목록 보기
        </Link>
      </div>
    </div>
  );
}

/** 걸러진 줄과 이유를 양식과 같은 모양의 CSV로 받는다. 고쳐서 그대로 다시 올릴 수 있다. */
function RejectedFileButton({ rows }: { rows: ImportRow[] }) {
  const rejected = rows.filter(isRejected);
  if (rejected.length === 0) return null;

  function download() {
    const csv = toCsv([
      [...IMPORT_COLUMNS.map((column) => column.title), "이유"],
      ...rejected.map((row) => [...(row.cells ?? []), row.detail]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "상품등록_오류.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" variant="outline" onClick={download}>
      오류 파일 받기
    </Button>
  );
}
