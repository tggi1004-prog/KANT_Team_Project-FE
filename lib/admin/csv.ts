// CSV 읽기와 쓰기. DB를 부르지 않아 서버와 클라이언트 양쪽에서 쓸 수 있다.

/** CSV 글자를 줄과 칸으로 나눈다. 따옴표 안의 쉼표와 줄바꿈은 값으로 본다. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"'; // ""는 따옴표 글자 하나
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === ",") endCell();
    else if (char === "\n") endRow();
    else if (char === "\r") {
      if (text[i + 1] === "\n") i++;
      endRow();
    } else cell += char;
  }
  if (cell || row.length > 0) endRow();
  return rows;
}

/** 엑셀에서 한글이 깨지지 않도록 BOM을 붙인 CSV를 만든다. */
export function toCsv(rows: string[][]): string {
  const escape = (value: string) =>
    /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return "\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n") + "\r\n";
}
