const { normalize, luhnCheck, detectBrand } = require("../src/index");

test("normalize removes non-digits", () => {
  expect(normalize("4111 1111 1111 1111")).toBe("4111111111111111");
});

test("luhnCheck validates known good and bad numbers", () => {
  expect(luhnCheck("4111111111111111")).toBe(true); // Visa
  expect(luhnCheck("4111111111111")).toBe(false); // invalid
});

test("detectBrand identifies Visa, MasterCard, Amex, Discover, Elo and Hipercard", () => {
  expect(detectBrand("4111111111111111")).toBe("Visa");
  expect(detectBrand("5500000000000004")).toBe("MasterCard");
  expect(detectBrand("378282246310005")).toBe("American Express");
  // exemplo Diners Club (30569309025904)
  expect(detectBrand("30569309025904")).toBe("Diners Club");
  expect(detectBrand("6011000000000004")).toBe("Discover");
  expect(detectBrand("5041000000000000")).toBe("Elo");
  // exemplo JCB (3528-3589)
  expect(detectBrand("3583136035960088")).toBe("JCB");
  // exemplo Maestro prefix
  expect(detectBrand("5018000000000000")).toBe("Maestro");
  expect(detectBrand("6062000000000000")).toBe("Hipercard");
});
