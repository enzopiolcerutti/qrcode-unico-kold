# Kold · site da demo

**gelado pra um, melhor pra dois.** Site mobile do pitch final do Kold no Nestlé Campus Challenge.

- Demo: https://enzopiolcerutti.github.io/qrcode-unico-kold/t/DEMO
- QR do slide desenhado como a tampa (fundo transparente): [`qr/qr-tampa.png`](qr/qr-tampa.png) e [`qr/qr-tampa-legenda.png`](qr/qr-tampa-legenda.png) ("aponte a câmera para a tampa")
- QR simples: [`qr/qr-kold-demo.png`](qr/qr-kold-demo.png) (2450 px) e [`qr/qr-kold-demo.svg`](qr/qr-kold-demo.svg)

## Telas

| Rota | Tela |
| --- | --- |
| `/t/:codigo` | Tampa escaneada: +1 ponto, cartela enchendo e, em seguida, **presente liberado** → "Enviar pra um amigo" (Web Share) |
| `/` | Minha cartela: pontos, **Escaneie seu Kold**, passar ponto (e "1 presente pra enviar", se ainda não enviou) |
| `/escanear` | Câmera do próprio site lê o QR da tampa e abre `/t/:codigo` (sem câmera: "Usar tampa de demonstração") |
| `/presentear` | Reserva para aparelhos sem Web Share: QR e link do presente, com botão de copiar |
| `/presente/:codigo` | Amigo: CPF → primeira compra confirmada → Pix → sucesso |
| `/passar` → `/passar/:amigo` | Passar um ponto pra um amigo |

Escanear libera **1 presente por pessoa**. Depois de enviado, os próximos scans dão só +1 ponto.

**Visual:** o mesmo do Kold, clean. Fundo claro, bege do logo, marrom do café e tampa branca (`src/style.css`, logo em `public/kold-logo.png`).

**Resetar a demo:** segure o logo "Kold" por 3 segundos (volta a 7/10 e devolve o presente).

## O que é simulado

Não existe backend. Tudo roda no navegador:

- **Estado**: `localStorage` de cada celular (`src/state.js`). Todo aparelho começa com 7/10 e 3 amigos fake.
- **Código DEMO**: fixo, igual para todos, aceito infinitas vezes. Códigos únicos (`/t/K7F3Q9`) já são aceitos pela rota, **sem validação** (ver `registrarTampa`).
- **CPF**: aceita qualquer número de 11 dígitos, espera 1,2 s e aprova. Não é salvo em lugar nenhum: só aparece mascarado (`***.456.789-**`). A tela avisa isso.
- **Pix**: nenhum Pix é enviado e a chave não é guardada.

## Rodar

```sh
npm install
npm run dev       # http://localhost:5173/qrcode-unico-kold/t/DEMO (e na rede local, pra testar no celular)
npm run build     # gera dist/ (+ t/DEMO.html e 404.html pro GitHub Pages)
npm run deploy    # publica dist/ na branch gh-pages
npm run qr        # regenera o QR simples
npm run qr:tampa  # regenera o QR na tampa
```

Stack: Vite (só no build) + JavaScript puro + [`uqr`](https://github.com/unjs/uqr) para gerar QR + [`jsQR`](https://github.com/cozmo/jsQR) para ler QR na câmera onde não há `BarcodeDetector` (iPhone). ~16 KB gzip no carregamento; o jsQR (~47 KB gzip) só baixa quando a câmera abre.
