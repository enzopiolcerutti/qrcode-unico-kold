// Prepara o dist/ para o GitHub Pages (que não tem rewrite de SPA):
// - rotas conhecidas viram arquivos .html, respondendo 200 sem redirect (/t/DEMO → t/DEMO.html)
// - qualquer outra rota (/presente/:codigo, futuros /t/K7F3Q9) cai no 404.html, que é o próprio app
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const index = join(dist, 'index.html');

for (const rota of ['t/DEMO', 'escanear', 'presentear', 'passar']) {
  const destino = join(dist, `${rota}.html`);
  mkdirSync(dirname(destino), { recursive: true });
  copyFileSync(index, destino);
}
copyFileSync(index, join(dist, '404.html'));
writeFileSync(join(dist, '.nojekyll'), '');
console.log('postbuild: t/DEMO.html, escanear.html, presentear.html, passar.html, 404.html, .nojekyll');
