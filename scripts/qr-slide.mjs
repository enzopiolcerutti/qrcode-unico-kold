// Gera o QR do slide (fixo, igual pra todo mundo) apontando para /t/DEMO.
// Saída: qr/qr-kold-demo.svg (vetor) e qr/qr-kold-demo.png (2450 px, via Chrome headless).
// uso: node scripts/qr-slide.mjs [url]
import { encode } from 'uqr';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const URL_DEMO = process.argv[2] || 'https://enzopiolcerutti.github.io/qrcode-unico-kold/t/DEMO';
const MODULO = 50; // px por módulo no PNG
const MARGEM = 4; // zona branca obrigatória (4 módulos)
const COR = '#2A150B';
const TAMPA = '#3B2416';
const CREME = '#F4E9DA';

// ECC H (30%): aguenta o "Kold" no centro com folga
const qr = encode(URL_DEMO, { ecc: 'H', border: 0 });
const n = qr.size;
const total = n + MARGEM * 2;
const px = total * MODULO;

// área do logo (em módulos), centralizada: 13 x 7 ≈ 5% do código
const lw = 13;
const lh = 7;
const lx = (n - lw) / 2;
const ly = (n - lh) / 2;
const noLogo = (x, y) => x >= Math.floor(lx) && x < Math.floor(lx) + lw && y >= Math.floor(ly) && y < Math.floor(ly) + lh;

let d = '';
for (let y = 0; y < n; y++) {
  for (let x = 0; x < n; ) {
    if (!qr.data[y][x] || noLogo(x, y)) {
      x++;
      continue;
    }
    let k = 1;
    while (x + k < n && qr.data[y][x + k] && !noLogo(x + k, y)) k++;
    d += `M${x + MARGEM} ${y + MARGEM}h${k}v1h-${k}z`;
    x += k;
  }
}

const cx = MARGEM + n / 2;
const cy = MARGEM + n / 2;
const pw = lw - 0.8;
const ph = lh - 0.8;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${total} ${total}">
  <rect width="${total}" height="${total}" fill="#FFFFFF"/>
  <path d="${d}" fill="${COR}" shape-rendering="crispEdges"/>
  <rect x="${cx - pw / 2}" y="${cy - ph / 2}" width="${pw}" height="${ph}" rx="1.8" fill="${TAMPA}"/>
  <text x="${cx}" y="${cy + 1.55}" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" font-size="4.4" font-weight="900" letter-spacing="-0.2" fill="${CREME}">Kold</text>
</svg>
`;

const dir = fileURLToPath(new URL('../qr/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(dir + 'qr-kold-demo.svg', svg);
console.log(`QR v${qr.version} (${n}x${n} módulos, ECC H) → ${URL_DEMO}`);
console.log(`SVG: ${dir}qr-kold-demo.svg`);

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (existsSync(chrome)) {
  writeFileSync(dir + '.render.html', `<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  execFileSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${px},${px}`,
    `--screenshot=${dir}qr-kold-demo.png`,
    `file://${dir}.render.html`,
  ], { stdio: 'ignore' });
  console.log(`PNG: ${dir}qr-kold-demo.png (${px}x${px})`);
} else {
  console.log('Chrome não encontrado: abra o SVG e exporte como PNG.');
}
