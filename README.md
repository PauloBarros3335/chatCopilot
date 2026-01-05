# Credit Card Brand Detector

Projeto que identifica a **bandeira** (Visa, MasterCard, Elo, Amex, Discover, Hipercard etc.) de um cartão de crédito com base no número.

## Como rodar

1. Instale dependências:

```bash
npm install
```

2. Rodar os exemplos:

```bash
npm run example
# ou
node src/index.js --example
```

3. Testar um número específico:

```bash
node src/index.js "4111 1111 1111 1111"
```

4. Tentar OCR em uma imagem (opcional):

- Instale o OCR opcional:

```bash
npm install tesseract.js
```

- Rode:

```bash
node src/index.js assets/base.png
```

Se `tesseract.js` não estiver instalado, a função de OCR retorna instrução de instalação. Para instalar: `npm install tesseract.js`.

## Scripts úteis

- `npm start` — executa `node src/index.js`
- `npm run example` — executa os exemplos adicionados
- `npm test` — executa testes com Jest
- `npm run lint` — executa ESLint

## Estrutura

- `src/` — código-fonte
- `assets/` — imagens de teste (já existe `assets/base.png`)

## Licença

MIT
