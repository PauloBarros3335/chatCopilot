const { detectBrandFromText } = require("../src/index");

test("detectBrandFromText returns candidates for base-like OCR text", () => {
  const raw = `| Bandeira | Namero iicial

[visa | Comeca sempre com o imero 4. |
[Mastercara | Comesa com digtos ene 51 55,00 ene 221 2 2720.
[eo | Pode comecar com vans mervaios como 4011, 4312, 4385, ene outros.
| american Express | incia com 34 0u37.
`;

  const res = detectBrandFromText(raw);
  // Pode retornar 'Multiple' com candidatos ou retornar uma bandeira direta se a montagem achar um candidato
  expect([
    "Multiple",
    "Visa",
    "MasterCard",
    "American Express",
    "Elo",
  ]).toContain(res.brand);
  if (res.number === null) {
    // se não extraiu número, deve fornecer candidatos (fallback). O OCR pode ser imperfeito — verificamos
    // pelo menos as bandeiras mais prováveis ('MasterCard' e 'Elo') em `candidates`.
    expect(res.candidates).toEqual(
      expect.arrayContaining(["MasterCard", "Elo"])
    );
  }
});

test("detectBrandFromText extracts number and detects Visa", () => {
  const raw = "Cartao: 4111 1111 1111 1111\nNome: Teste";
  const res = detectBrandFromText(raw);
  expect(res.brand).toBe("Visa");
  expect(res.number).toBe("4111111111111111");
  expect(res.luhn).toBe(true);
});
test("detectBrandFromText assembles number from split groups (handles OCR I->1)", () => {
  const raw = "Numero:\n411I\n1111 1111\n1111\n";
  const res = detectBrandFromText(raw);
  expect(res.brand).toBe("Visa");
  expect(res.number).toBe("4111111111111111");
  expect(res.luhn).toBe(true);
});

test("detectBrandFromText corrects OCR misreads in continuous number", () => {
  const raw = "Cartao: 411I 1111 1111 1111\nNome: Teste";
  const res = detectBrandFromText(raw);
  expect(res.brand).toBe("Visa");
  expect(res.number).toBe("4111111111111111");
  expect(res.luhn).toBe(true);
  expect(res.confidence).toBe("high");
});
