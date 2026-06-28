import {
  chooseAmount,
  compactText,
  normalizeDate,
  normalizeNumber,
  normalizeText,
} from "../src/reconciliation/utils/normalization";

describe("normalization", () => {
  it("normalizes punctuation, bidi marks, Arabic variants, and spacing", () => {
    expect(normalizeText("  ‏شركة  الإختبار، LLC  ")).toBe("شركة الاختبار llc");
    expect(compactText("FT-26001 HH4LM")).toBe("ft26001hh4lm");
  });

  it("normalizes amounts safely", () => {
    expect(normalizeNumber("1,234.50 EGP")).toBe(1234.5);
    expect(normalizeNumber("(25.00)")).toBe(25);
    expect(chooseAmount(0, "120")).toBe(120);
  });

  it("parses Excel, ISO, and day-first dates", () => {
    expect(normalizeDate(46022)?.toISOString().slice(0, 10)).toBe("2025-12-31");
    expect(normalizeDate("2026-03-10")?.toISOString().slice(0, 10)).toBe("2026-03-10");
    expect(normalizeDate("10/03/2026")?.toISOString().slice(0, 10)).toBe("2026-03-10");
  });
});
