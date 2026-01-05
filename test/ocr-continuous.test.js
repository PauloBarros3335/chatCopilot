const { detectBrandFromText } = require("../src/index");

test("detectBrandFromText returns low-confidence for continuous non-Luhn number from OCR", () => {
  const raw = "Texto OCR: 5155002212720 encontrado";
  const res = detectBrandFromText(raw);
  expect(res.number).toBeNull();
  expect(res.luhn).toBe(false);
  expect(res.confidence).toBe("low");
  expect(res.candidates).toContain("MasterCard");
  expect(res.source).toBe("ocr-continuous");
});
