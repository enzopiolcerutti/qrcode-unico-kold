import { encode } from 'uqr';

// Gera um QR em SVG (vetor, nítido em qualquer tela).
export function qrSvg(texto, { ecc = 'M', borda = 3, cor = '#2A150B', fundo = '#F4E9DA' } = {}) {
  const { data, size } = encode(texto, { ecc, border: borda });
  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; ) {
      if (!data[y][x]) {
        x++;
        continue;
      }
      let n = 1;
      while (x + n < size && data[y][x + n]) n++;
      d += `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code do presente">` +
    `<rect width="${size}" height="${size}" fill="${fundo}"/><path d="${d}" fill="${cor}"/></svg>`
  );
}
