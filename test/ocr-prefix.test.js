const { detectBrandFromText } = require("../src/index");

test("detectBrandFromText returns low-confidence prefix-only when assembled candidate fails Luhn", () => {
  // Monta um candidato '5155002212720' a partir de grupos — prefixo 51 => MasterCard
  const raw = "Partes:\n51\n5500\n2212720\nOutro texto";
  const res = detectBrandFromText(raw);
  expect(res.number).toBeNull();
  expect(res.luhn).toBe(false);
  expect(res.confidence).toBe("low");
  // quando há grupos que se juntam com quebras de linha, tratamos como 'ocr-continuous' (mesmo que não passe no Luhn)
  expect(res.source).toBe("ocr-continuous");
  expect(res.candidates).toContain("MasterCard");
});
