const { detectBrandFromText } = require("../src/index");

test("detectBrandFromText returns candidates for base-like OCR text", () => {
  const raw = `| Bandeira | Namero iicial

[visa | Comeca sempre com o imero 4. |
[Mastercara | Comesa com digtos ene 51 55,00 ene 221 2 2720.
[eo | Pode comecar com vans mervaios como 4011, 4312, 4385, ene outros.
| american Express | incia com 34 0u37.
`;

  const res = detectBrandFromText(raw);
  expect(res.brand).toBe("Multiple");
  expect(res.candidates).toEqual(
    expect.arrayContaining(["Visa", "MasterCard", "American Express", "Elo"])
  );
  expect(res.number).toBeNull();
});

test("detectBrandFromText extracts number and detects Visa", () => {
  const raw = "Cartao: 4111 1111 1111 1111\nNome: Teste";
  const res = detectBrandFromText(raw);
  expect(res.brand).toBe("Visa");
  expect(res.number).toBe("4111111111111111");
  expect(res.luhn).toBe(true);
});
