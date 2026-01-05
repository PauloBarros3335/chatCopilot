// Funções para normalizar número, verificar Luhn e detectar a bandeira do cartão

function normalize(number) {
  return (number || "").toString().replace(/\D/g, "");
}

function luhnCheck(number) {
  const digits = normalize(number);
  if (!digits) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function detectBrand(number) {
  const num = normalize(number);
  if (!num) return "Unknown";

  // American Express: 34 or 37
  if (/^3[47]/.test(num)) return "American Express";

  // Diners Club: 300-305, 36, 38-39 (ex.: 30569309025904)
  if (/^(30[0-5]|36|38|39)/.test(num)) return "Diners Club";

  // Hipercard: geralmente começa com 6062
  if (/^6062/.test(num)) return "Hipercard";

  // Discover: 6011, 65, ou 644-649
  if (/^6011/.test(num) || /^65/.test(num) || /^64[4-9]/.test(num))
    return "Discover";

  // MasterCard: 51-55 ou 2221-2720
  if (/^5[1-5]/.test(num)) return "MasterCard";
  const first4 = parseInt(num.slice(0, 4), 10);
  if (!Number.isNaN(first4) && first4 >= 2221 && first4 <= 2720)
    return "MasterCard";

  // Elo: pode começar com vários intervalos (ex.: 4011, 4312, 4389, entre outros)
  const eloPrefixes = [
    "4011",
    "4312",
    "4389",
    "4514",
    "4576",
    "5041",
    "5066",
    "5090",
    "6277",
    "6362",
    "6363",
  ];
  if (eloPrefixes.some((p) => num.startsWith(p))) return "Elo";

  // Maestro: prefixes comuns
  const maestroPrefixes = [
    "5018",
    "5020",
    "5038",
    "6304",
    "6759",
    "6761",
    "6762",
    "6763",
  ];
  if (maestroPrefixes.some((p) => num.startsWith(p))) return "Maestro";

  // JCB: intervalos 3528-3589
  const first4ForJcb = parseInt(num.slice(0, 4), 10);
  if (
    !Number.isNaN(first4ForJcb) &&
    first4ForJcb >= 3528 &&
    first4ForJcb <= 3589
  )
    return "JCB";

  // Visa: começa com 4
  if (/^4/.test(num)) return "Visa";

  return "Unknown";
}

// detectBrandFromText processa o texto (por exemplo, saída do OCR) e tenta extrair
// um número de cartão ou inferir possíveis bandeiras a partir do conteúdo.
function detectBrandFromText(text) {
  const t = text || "";

  // Correções comuns do OCR (aplicadas somente nas sequências numéricas):
  function correctOcrDigits(s) {
    // Mapeamento das trocas comuns
    return s.replace(/[OIlSBZoz]/g, (c) => {
      switch (c) {
        case "O":
        case "o":
          return "0";
        case "I":
        case "l":
        case "L":
          return "1";
        case "S":
        case "s":
          return "5";
        case "B":
          return "8";
        case "Z":
        case "z":
          return "2";
        default:
          return c;
      }
    });
  }

  // procurar sequências de 13-19 dígitos (ou caracteres que parecem dígitos) possivelmente separadas por espaços, hífens ou pontos
  const match = t.match(/((?:[0-9OIlSBZoz][\s\-.]*){13,19})/i);
  if (!match) {
    // Se não há número completo, tentar montar número a partir de blocos numéricos detectados
    const candidates = new Set();
    const lower = t.toLowerCase();

    // tentativa avançada: montar número a partir de blocos numéricos (incluindo caracteres trocados)
    const rawGroups = t.match(/[0-9OIlSBZoz]{2,6}/gi) || [];
    const groups = rawGroups.map((g) => correctOcrDigits(g).replace(/\D/g, ""));

    // Primeiro: procurar candidatos que passam no Luhn (alta confiança)
    const prefixOnly = []; // armazena {brand, number} para candidatos só por prefixo
    for (let i = 0; i < groups.length; i++) {
      let cand = "";
      for (let j = i; j < Math.min(groups.length, i + 8); j++) {
        cand += groups[j];
        if (cand.length >= 13 && cand.length <= 19) {
          if (luhnCheck(cand)) {
            return {
              brand: detectBrand(cand),
              number: cand,
              luhn: true,
              confidence: "high",
              source: "assembled-luhn",
              rawText: text,
            };
          }
          const b = detectBrand(cand);
          if (b !== "Unknown") {
            prefixOnly.push({ brand: b, number: cand });
          }
        }
        if (cand.length > 19) break;
      }
    }

    // Se encontrou apenas candidatos por prefixo, retorna com confiança baixa (não inclui número)
    if (prefixOnly.length > 0) {
      const brands = Array.from(new Set(prefixOnly.map((p) => p.brand)));
      const nums = prefixOnly.map((p) => p.number);
      return {
        brand: brands.length === 1 ? brands[0] : "Multiple",
        candidates: brands,
        candidateNumbers: nums,
        number: null,
        luhn: false,
        confidence: "low",
        source: "prefix-only",
        rawText: text,
      };
    }

    // Se não montar um número, inferir bandeiras a partir do texto (nomes ou prefixos listados)
    if (lower.includes("visa")) candidates.add("Visa");
    if (lower.includes("master")) candidates.add("MasterCard");
    if (lower.includes("elo")) candidates.add("Elo");
    if (lower.includes("american")) candidates.add("American Express");
    if (lower.includes("discover")) candidates.add("Discover");
    if (lower.includes("hiper") || lower.includes("hipercard"))
      candidates.add("Hipercard");
    if (lower.includes("maestro")) candidates.add("Maestro");
    if (
      lower.match(
        /\b4011\b|\b4312\b|\b4389\b|\b4514\b|\b4576\b|\b5041\b|\b5066\b|\b5090\b/
      )
    )
      candidates.add("Elo");
    if (
      lower.match(
        /\b5018\b|\b5020\b|\b5038\b|\b6304\b|\b6759\b|\b6761\b|\b6762\b|\b6763\b/
      )
    )
      candidates.add("Maestro");
    if (lower.match(/\b6011\b|\b65\b|\b64[4-9]\b/)) candidates.add("Discover");
    if (lower.match(/\b6062\b/)) candidates.add("Hipercard");

    const arr = Array.from(candidates);
    if (arr.length === 0)
      return { brand: "Unknown", number: null, luhn: false, rawText: text };
    return {
      brand: arr.length === 1 ? arr[0] : "Multiple",
      candidates: arr,
      number: null,
      luhn: false,
      rawText: text,
    };
  }

  // remove quaisquer separadores e mantém apenas dígitos, aplicando correções de OCR
  const rawMatch = match[0];
  const correctedMatch = correctOcrDigits(rawMatch);
  const number = correctedMatch.replace(/\D/g, "");
  // se número completo passar no Luhn, aceitamos com alta confiança
  if (luhnCheck(number)) {
    return {
      brand: detectBrand(number),
      number,
      luhn: true,
      confidence: "high",
      source: "ocr-continuous",
      rawText: text,
      correctedMatch,
    };
  }

  // se não passar no Luhn, não retornamos o número diretamente — retornamos candidatos por prefixo com baixa confiança
  const candidates = new Set();
  const lower = t.toLowerCase();
  if (lower.includes("visa")) candidates.add("Visa");
  if (lower.includes("master")) candidates.add("MasterCard");
  if (lower.includes("elo")) candidates.add("Elo");
  if (lower.includes("american")) candidates.add("American Express");
  if (lower.includes("discover")) candidates.add("Discover");
  if (lower.includes("hiper") || lower.includes("hipercard"))
    candidates.add("Hipercard");
  if (lower.includes("maestro")) candidates.add("Maestro");
  // incluir a marca detectada pelo prefixo do número extraído
  const b = detectBrand(number);
  if (b !== "Unknown") candidates.add(b);

  const arr = Array.from(candidates);
  if (arr.length === 0) {
    return { brand: "Unknown", number: null, luhn: false, rawText: text };
  }

  return {
    brand: arr.length === 1 ? arr[0] : "Multiple",
    candidates: arr,
    candidateNumbers: [number],
    number: null,
    luhn: false,
    confidence: "low",
    source: "ocr-continuous",
    rawText: text,
  };
}

// detectBrandFromImage tenta usar tesseract.js para extrair texto do caminho da imagem
// e então procura um número de cartão (13-19 dígitos). A dependência é opcional; se não
// estiver instalada, a função retorna um erro informando como instalar.
async function detectBrandFromImage(imagePath) {
  let tesseract;
  try {
    tesseract = require("tesseract.js");
  } catch (err) {
    throw new Error(
      "Dependência ausente: instale 'tesseract.js' (npm install tesseract.js) para usar OCR"
    );
  }

  let text = "";

  try {
    // Caso: tesseract.js exporta createWorker (API típica)
    if (typeof tesseract.createWorker === "function") {
      const { createWorker } = tesseract;
      const worker = createWorker();

      // algumas versões precisam de load/loadLanguage/initialize; outras expõem recognize direto
      if (typeof worker.load === "function") {
        await worker.load();
        if (typeof worker.loadLanguage === "function")
          await worker.loadLanguage("eng");
        if (typeof worker.initialize === "function")
          await worker.initialize("eng");
      }

      if (typeof worker.recognize === "function") {
        const res = await worker.recognize(imagePath);
        text = res?.data?.text || res?.text || "";
      } else if (typeof tesseract.recognize === "function") {
        const res = await tesseract.recognize(imagePath, "eng");
        text = res?.data?.text || res?.text || "";
      } else {
        throw new Error(
          "API do tesseract.js incompatível: método recognize não encontrado"
        );
      }

      if (typeof worker.terminate === "function") await worker.terminate();

      // Caso: tesseract.js exporta função recognize diretamente
    } else if (typeof tesseract.recognize === "function") {
      const res = await tesseract.recognize(imagePath, "eng");
      text = res?.data?.text || res?.text || "";
    } else {
      throw new Error(
        "API do tesseract.js desconhecida. Atualize a versão ou ajuste o código."
      );
    }
  } catch (err) {
    // Re-lança com prefixo para manter a mensagem consistente com o resto do código
    throw new Error("Erro OCR: " + (err.message || String(err)));
  }

  return detectBrandFromText(text);
}

// Função de exemplo para testes rápidos
async function runExamples() {
  const samples = [
    "6062 8209 2714 4470", // Visa
    // "5500 0000 0000 0004", // MasterCard
    // "378282246310005", // American Express
    // "6011 0000 0000 0004", // Discover
    // "6062 0000 0000 0000", // Hipercard (exemplo)
    // "5041 0000 0000 0000", // Elo (exemplo)
  ];

  console.log("Executando exemplos de detecção de bandeira:\n");
  for (const s of samples) {
    const normalized = normalize(s);
    console.log({
      input: s,
      number: normalized,
      brand: detectBrand(normalized),
      luhn: luhnCheck(normalized),
    });
  }

  // Tentar OCR na imagem padrão, se existir
  const path = "assets/base.png";
  const fs = require("fs");
  if (fs.existsSync(path)) {
    console.log("\nTentando OCR em", path, "...");
    try {
      const res = await detectBrandFromImage(path);
      console.log("Resultado OCR:", res);
    } catch (err) {
      console.error("Erro OCR:", err.message);
    }
  } else {
    console.log("\nImagem", path, "não encontrada — pule OCR.");
  }
}

module.exports = {
  normalize,
  luhnCheck,
  detectBrand,
  detectBrandFromText,
  detectBrandFromImage,
  runExamples,
};

// CLI simples para testes: node src/index.js <numero-ou-caminho-da-imagem> ou node src/index.js --example
if (require.main === module) {
  const arg = process.argv[2];
  if (!arg) {
    console.log("Uso: node src/index.js <numero-do-cartao|caminho-da-imagem>");
    console.log(
      "Dica: rode 'node src/index.js --example' para ver exemplos prontos."
    );
    process.exit(1);
  }

  if (arg === "example" || arg === "--example" || arg === "-e") {
    runExamples().catch((err) =>
      console.error("Erro nos exemplos:", err.message)
    );
  } else if (/\D/.test(arg) && !/\d{13,19}/.test(arg)) {
    // tentar OCR
    detectBrandFromImage(arg)
      .then((res) => console.log("Resultado OCR:", res))
      .catch((err) => console.error("Erro:", err.message));
  } else {
    const brand = detectBrand(arg);
    console.log({ number: normalize(arg), brand, luhn: luhnCheck(arg) });
  }
}
