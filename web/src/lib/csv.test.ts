import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

const BOM = "\uFEFF";

describe("toCsv", () => {
  it("starts with a byte order mark and ends every line with CRLF", () => {
    expect(toCsv(["A", "B"], [[1, "x"]])).toBe(`${BOM}A,B\r\n1,x\r\n`);
    expect(toCsv(["A"], [])).toBe(`${BOM}A\r\n`);
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(
      toCsv(["A"], [["a,b"], ['say "hi"'], ["two\nlines"], ["cr\rhere"]]),
    ).toBe(
      `${BOM}A\r\n"a,b"\r\n"say ""hi"""\r\n"two\nlines"\r\n"cr\rhere"\r\n`,
    );
  });

  it("keeps outer spaces by quoting", () => {
    expect(toCsv(["A"], [[" padded "]])).toBe(`${BOM}A\r\n" padded "\r\n`);
  });

  it("writes nothing for missing values and plain digits for numbers", () => {
    expect(toCsv(["A", "B", "C", "D"], [[null, undefined, 0, -12.5]])).toBe(
      `${BOM}A,B,C,D\r\n,,0,-12.5\r\n`,
    );
  });

  it("stops a spreadsheet from running text as a formula", () => {
    expect(
      toCsv(["A"], [["=1+1"], ["+84 123"], ["-oops"], ["@cmd"], ["\tTab"]]),
    ).toBe(`${BOM}A\r\n'=1+1\r\n'+84 123\r\n'-oops\r\n'@cmd\r\n'\tTab\r\n`);
    expect(toCsv(["A"], [["a;=1+1"]])).toBe(`${BOM}A\r\n"a;=1+1"\r\n`);
    expect(toCsv(["=A"], [])).toBe(`${BOM}'=A\r\n`);
  });

  it("keeps Vietnamese text as it is", () => {
    expect(toCsv(["Tên"], [["Nguyễn Thị Ánh"]])).toBe(
      `${BOM}Tên\r\nNguyễn Thị Ánh\r\n`,
    );
  });
});
