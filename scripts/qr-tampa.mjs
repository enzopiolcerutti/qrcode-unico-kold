// QR do slide desenhado como a TAMPA do Kold (não temos protótipo físico: o slide é a tampa).
// Saída (fundo transparente, para colocar direto no slide):
//   qr/qr-tampa.png          só a tampa (3000 x 3000)
//   qr/qr-tampa-legenda.png  tampa + "aponte a câmera para a tampa" (3000 x 3560)
//   qr/qr-tampa.svg          vetor da tampa
// uso: node scripts/qr-tampa.mjs [url]
import { encode } from 'uqr';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const URL_DEMO = process.argv[2] || 'https://enzopiolcerutti.github.io/qrcode-unico-kold/t/DEMO';
// Kold: tampa branca, detalhes em bege, texto e QR em marrom café
const COR = '#2A150B';
const TAMPA = '#FFFFFF';
const BEGE = '#E7D7C1';
const CAFE = '#3B2416';
const FONTE = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif";

const qr = encode(URL_DEMO, { ecc: 'H', border: 0 });
const n = qr.size; // 41 módulos
const M = 32; // px por módulo
const L = 3000; // lado da tampa
const c = L / 2;

// Disco branco: os cantos do QR ficam a 4+ módulos da borda (zona branca obrigatória)
const rBranco = Math.ceil((n / 2) * Math.SQRT2 + 4.5) * M;
const rBorda = 1385; // raio médio da borda serrilhada
const dentes = 24;

// borda serrilhada (como uma tampa de garrafa)
const pts = [];
for (let i = 0; i < 720; i++) {
  const t = (i / 720) * Math.PI * 2;
  const r = rBorda + 34 * Math.cos(dentes * t);
  pts.push(`${(c + r * Math.cos(t)).toFixed(1)},${(c + r * Math.sin(t)).toFixed(1)}`);
}

// módulos do QR
const x0 = c - (n * M) / 2;
let d = '';
for (let y = 0; y < n; y++) {
  for (let x = 0; x < n; ) {
    if (!qr.data[y][x]) {
      x++;
      continue;
    }
    let k = 1;
    while (x + k < n && qr.data[y][x + k]) k++;
    d += `M${x0 + x * M} ${x0 + y * M}h${k * M}v${M}h-${k * M}z`;
    x += k;
  }
}

// texto em volta da borda
const rTexto = (rBranco + 26 + rBorda - 46) / 2;
const volta = 2 * Math.PI * rTexto;
const circulo = `M ${c} ${c - rTexto} a ${rTexto} ${rTexto} 0 1 1 0 ${2 * rTexto} a ${rTexto} ${rTexto} 0 1 1 0 ${-2 * rTexto}`;

const tampa = (dy = 0) => `
  <g transform="translate(0 ${dy})">
    <ellipse cx="${c}" cy="${c + 70}" rx="${rBorda}" ry="${rBorda * 0.97}" fill="rgba(59,36,22,0.32)" filter="url(#sombra)"/>
    <polygon points="${pts.join(' ')}" fill="${TAMPA}" stroke="${BEGE}" stroke-width="6"/>
    <circle cx="${c}" cy="${c}" r="${rBorda - 46}" fill="none" stroke="${BEGE}" stroke-width="10"/>
    <path id="borda" d="${circulo}" fill="none"/>
    <text font-family="${FONTE}" font-size="134" font-weight="900" fill="${CAFE}" dominant-baseline="central">
      <textPath href="#borda" textLength="${(volta - 40).toFixed(0)}" lengthAdjust="spacing">KOLD · GELADO PRA UM · MELHOR PRA DOIS ·</textPath>
    </text>
    <circle cx="${c}" cy="${c}" r="${rBranco + 26}" fill="${BEGE}"/>
    <circle cx="${c}" cy="${c}" r="${rBranco}" fill="#FFFFFF"/>
    <path d="${d}" fill="${COR}" shape-rendering="crispEdges"/>
  </g>`;

const defs = `<defs><filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="38"/></filter></defs>`;
const svgTampa = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}" viewBox="0 0 ${L} ${L}">${defs}${tampa()}</svg>\n`;
const H2 = L + 560;
const svgLegenda = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H2}" viewBox="0 0 ${L} ${H2}">${defs}${tampa()}
  <text x="${c}" y="${L + 300}" text-anchor="middle" font-family="${FONTE}" font-size="190" font-weight="800" letter-spacing="-4" fill="${CAFE}">aponte a câmera para a tampa</text>
</svg>\n`;

const dir = fileURLToPath(new URL('../qr/', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(dir + 'qr-tampa.svg', svgTampa);
console.log(`QR v${qr.version} (${n}x${n}, ECC H) → ${URL_DEMO}`);

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
  console.log('Chrome não encontrado: abra o SVG e exporte como PNG.');
  process.exit(0);
}
for (const [nome, svg, w, h] of [
  ['qr-tampa', svgTampa, L, L],
  ['qr-tampa-legenda', svgLegenda, L, H2],
]) {
  const html = dir + `.${nome}.html`;
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
  execFileSync(chrome, [
    '--headless',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--default-background-color=00000000',
    `--window-size=${w},${h}`,
    `--screenshot=${dir}${nome}.png`,
    `file://${html}`,
  ], { stdio: 'ignore' });
  console.log(`PNG: ${dir}${nome}.png (${w}x${h})`);
}
