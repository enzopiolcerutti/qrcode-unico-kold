import './style.css';
import * as S from './state.js';
import { formatarCpf, cpfMascarado, soDigitos } from './cpf.js';
import { qrSvg } from './qr.js';

const BASE = import.meta.env.BASE_URL; // "/qrcode-unico-kold/"
const view = document.getElementById('view');
const voltarBtn = document.getElementById('voltar');
const logo = document.getElementById('logo');
const toastEl = document.getElementById('toast');

let voltarPara = null; // rota do botão ←
let flash = null; // efeito passado de uma tela para a próxima
let aoSair = null; // desmonta a tela atual (ex.: desliga a câmera)

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Ícones ---------- */

const ICONE_PRESENTE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5S10.5 4 8 4.5 7 8.5 12 8.5zM12 8.5s1.5-4.5 4-4 1 4-4 4z"/></svg>';

const CADEADO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

const ICONE_ESCANEAR =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="4"/></svg>';

const ICONE_CAMERA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.6-2h6.8L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.6"/></svg>';

const CHECK =
  '<svg class="check" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27"/><path d="M17 29l7.5 7.5L40 21"/></svg>';

const TAMPA = (() => {
  // tampa branca de garrafa: borda serrilhada + logo Kold no miolo
  const pts = [];
  for (let i = 0; i < 168; i++) {
    const t = (i / 168) * Math.PI * 2;
    const r = 46 + 2.4 * Math.cos(28 * t);
    pts.push(`${(50 + r * Math.cos(t)).toFixed(2)},${(50 + r * Math.sin(t)).toFixed(2)}`);
  }
  return (
    `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="#FFFFFF" stroke="rgba(59,36,22,.1)" stroke-width=".6"/>` +
    '<circle cx="50" cy="50" r="36" fill="#FBF8F3" stroke="rgba(59,36,22,.1)" stroke-width="1.2"/>' +
    `<image href="${BASE}kold-logo.png" x="28.5" y="37.4" width="43" height="25.3"/></svg>`
  );
})();

/* ---------- Roteamento (History API; o 404.html do GitHub Pages é o próprio app) ---------- */

function rota() {
  let p = location.pathname;
  p = p.startsWith(BASE) ? p.slice(BASE.length) : p.replace(/^\//, '');
  p = p.replace(/\.html$/, '').replace(/\/+$/, '');
  if (p === 'index') p = '';
  return p.split('/').map((parte) => {
    try {
      return decodeURIComponent(parte);
    } catch {
      return parte;
    }
  });
}

function ir(destino, { substituir = false } = {}) {
  history[substituir ? 'replaceState' : 'pushState'](null, '', BASE + destino);
  render();
}

function render() {
  const [a, b] = rota();
  if (a === 't' && b) telaTampa(b);
  else if (a === 'escanear') telaEscanear();
  else if (a === 'presentear') telaPresentear();
  else if (a === 'presente' && b) telaAmigo();
  else if (a === 'passar' && b) telaConfirmarPasse(b);
  else if (a === 'passar') telaPassar();
  else telaCartela();
  window.scrollTo(0, 0);
}

function montar(html, { voltar = null, tag = 'section' } = {}) {
  if (aoSair) {
    const sair = aoSair;
    aoSair = null;
    sair();
  }
  view.innerHTML = `<${tag} class="tela">${html}</${tag}>`;
  voltarPara = voltar;
  voltarBtn.style.visibility = voltar === null ? 'hidden' : 'visible';
  const el = view.firstElementChild;
  el.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => ir(b.dataset.ir)));
  return el;
}

voltarBtn.addEventListener('click', () => voltarPara !== null && ir(voltarPara));
window.addEventListener('popstate', render);

/* ---------- Peças ---------- */

function cartelaHtml(cheios, { novo = -1, saindo = -1 } = {}) {
  let h = `<div class="cartela" role="img" aria-label="${cheios} de ${S.META} pontos">`;
  for (let i = 0; i < S.META; i++) {
    const cls = ['slot'];
    if (i < cheios) cls.push('cheio');
    if (i === novo) cls.push('novo');
    if (i === saindo) cls.push('saindo');
    const premio = i === S.META - 1;
    if (premio) cls.push('premio');
    h += `<span class="${cls.join(' ')}">${premio ? ICONE_PRESENTE : ''}</span>`;
  }
  return h + '</div>';
}

function contagemHtml(n, classe = '') {
  return `<p class="contagem ${classe}"><b data-num>${n}</b>/${S.META}</p>`;
}

function trocarNumero(el, n, atraso) {
  setTimeout(() => {
    const b = el.querySelector('[data-num]');
    if (!b) return;
    b.textContent = n;
    b.classList.remove('pulo');
    void b.offsetWidth;
    b.classList.add('pulo');
  }, atraso);
}

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2600);
}

function carregando(btn, texto) {
  btn.disabled = true;
  btn.classList.add('carregando');
  btn.innerHTML = `<span class="spin" aria-hidden="true"></span>${texto}`;
}

/* ---------- 1. Tampa escaneada: /t/:codigo ---------- */

function telaTampa(bruto) {
  const codigo = S.normalizarCodigo(bruto);
  // Cada abertura do link vale +1. Recarregar a página ou voltar pelo histórico não
  // conta de novo (o resultado fica guardado no history.state desta entrada).
  let r = history.state && history.state.tampa === codigo ? history.state.resultado : null;
  if (!r) {
    r = S.registrarTampa(codigo);
    history.replaceState({ tampa: codigo, resultado: r }, '');
  }
  const demo = codigo === S.CODIGO_DEMO;
  const comPresente = S.presentePendente();

  const el = montar(`
    <div class="centro">
      <div class="tampa-anim">${TAMPA}<span class="selo-mais">+1 ponto</span></div>
      <h1>${r.completou ? 'Cartela completa!' : 'Tampa escaneada'}</h1>
      ${r.completou ? '<p class="sub destaque">Seu próximo Kold é grátis</p>' : ''}
      ${contagemHtml(r.antes)}
      ${cartelaHtml(r.depois, { novo: r.depois - 1 })}
      ${
        comPresente
          ? `<div class="revelar"><div>
        <div class="presente">
          <div class="presente-topo">
            <span class="presente-icone">${ICONE_PRESENTE}</span>
            <span class="presente-texto"><b>Presente liberado</b>1 Kold pra quem nunca provou</span>
          </div>
          <button class="btn" type="button" id="enviar">Enviar pra um amigo</button>
        </div>
      </div></div>`
          : ''
      }
    </div>
    <div class="acoes"><button class="btn" type="button" data-ir="">Ver minha cartela</button></div>
    ${demo ? '<p class="rodape">código de demonstração · na garrafa real, cada tampa tem o seu</p>' : ''}
  `);
  el.classList.add('tela-tampa');
  trocarNumero(el, r.depois, 850);
  if (comPresente) {
    // 2º tempo: depois do +1, a tampa sai e o presente aparece
    setTimeout(() => el.isConnected && el.classList.add('liberado'), 1800);
    const enviar = el.querySelector('#enviar');
    enviar.addEventListener('click', () => enviarPresente(enviar));
  }
}

/* Escanear a tampa libera 1 presente: um link que o amigo abre no celular dele. */
function linkPresente() {
  return `${location.origin}${BASE}presente/${S.codigoPresente()}`;
}

const TEXTO_CONVITE = 'Te dei um Kold! Gelado pra um, melhor pra dois.';

async function enviarPresente(btn) {
  const url = linkPresente();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Kold', text: TEXTO_CONVITE, url });
      S.marcarPresenteEnviado();
      btn.disabled = true;
      btn.classList.add('feito');
      btn.textContent = 'Presente enviado ✓';
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return; // fechou o menu sem enviar
    }
  }
  ir('presentear'); // sem Web Share: mostra o QR e o botão de copiar link
}

/* ---------- 2. Minha cartela: / ---------- */

function telaCartela() {
  const s = S.ler();
  const f = flash;
  flash = null;
  const passou = f && f.tipo === 'passou';
  const faltam = S.META - s.pontos;

  const el = montar(`
    <div class="centro">
      <p class="rotulo">Minha cartela</p>
      ${contagemHtml(passou ? f.antes : s.pontos, 'grande')}
      ${cartelaHtml(passou ? f.antes : s.pontos, passou ? { saindo: f.antes - 1 } : {})}
      ${s.gratis > 0 ? `<p class="selo">${s.gratis === 1 ? '1 Kold grátis liberado' : `${s.gratis} Kolds grátis liberados`}</p>` : `<p class="sub pequeno">faltam ${faltam} pro Kold grátis</p>`}
      ${s.presenteEnviado ? '' : `<button class="pilula" type="button" id="presente">${ICONE_PRESENTE}1 presente pra enviar</button>`}
    </div>
    <div class="acoes">
      <button class="btn" type="button" data-ir="escanear">${ICONE_ESCANEAR}Escaneie seu Kold</button>
      <button class="btn sec" type="button" data-ir="passar">Passar um ponto</button>
    </div>
  `);
  const pilula = el.querySelector('#presente');
  if (pilula) pilula.addEventListener('click', () => enviarPresente(pilula));

  if (passou) {
    trocarNumero(el, s.pontos, 650);
    toast(f.completou ? `${f.nome} completou a cartela!` : `1 ponto enviado pra ${f.nome}`);
  } else if (f && f.toast) {
    toast(f.toast);
  }
}

/* ---------- 3. Escanear: /escanear (a câmera do site lê o QR da tampa) ---------- */

function telaEscanear() {
  const el = montar(
    `
    <div class="centro">
      <h1>Escaneie seu Kold</h1>
      <div class="camera" id="camera">
        <video muted playsinline autoplay></video>
        <span class="mira"></span>
        <span class="spin" aria-hidden="true"></span>
      </div>
      <p class="sub pequeno" id="dica">Aponte para o QR da tampa</p>
    </div>
  `,
    { voltar: '' },
  );
  const caixa = el.querySelector('#camera');
  const video = caixa.querySelector('video');
  let stream = null;
  let ativo = true;
  let timer = null;
  let ultimoAviso = 0;

  function parar() {
    ativo = false;
    clearTimeout(timer);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  // saiu do navegador e voltou: desliga a câmera e abre de novo
  const aba = () => (document.visibilityState === 'visible' ? render() : parar());
  document.addEventListener('visibilitychange', aba);
  aoSair = () => {
    parar();
    document.removeEventListener('visibilitychange', aba);
  };

  iniciar();

  async function iniciar() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return falhou(false);
    const leitor = criarLeitorQr();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      });
    } catch (e) {
      return falhou(e && e.name === 'NotAllowedError');
    }
    if (!ativo) return parar(); // saiu da tela enquanto o celular pedia permissão
    video.srcObject = stream;
    try {
      await video.play();
    } catch {}
    caixa.classList.add('ao-vivo');
    let ler;
    try {
      ler = await leitor;
    } catch {
      return falhou(false);
    }
    const passo = async () => {
      if (!ativo) return;
      let texto = null;
      try {
        texto = await ler(video);
      } catch {}
      if (!ativo) return;
      if (texto && leu(texto)) return;
      timer = setTimeout(passo, 120);
    };
    passo();
  }

  function leu(texto) {
    const codigo = codigoDaTampa(texto);
    if (!codigo) {
      if (Date.now() - ultimoAviso > 2500) {
        ultimoAviso = Date.now();
        toast('Esse QR não é de uma tampa Kold');
      }
      return false;
    }
    parar();
    caixa.classList.add('lido');
    if (navigator.vibrate) navigator.vibrate(30);
    // substitui /escanear: o "voltar" da tela da tampa leva pra cartela, não pra câmera
    setTimeout(() => el.isConnected && ir('t/' + codigo, { substituir: true }), 260);
    return true;
  }

  function falhou(bloqueada) {
    parar();
    caixa.innerHTML = `<div class="camera-erro">${ICONE_CAMERA}<b>${bloqueada ? 'Câmera bloqueada' : 'Câmera indisponível'}</b>${
      bloqueada ? 'Libere a câmera para este site nas configurações do navegador.' : 'Use a câmera do celular no QR da tampa.'
    }</div>`;
    el.querySelector('#dica').remove();
    // a demo nunca trava: dá pra seguir com a tampa de demonstração
    el.insertAdjacentHTML('beforeend', '<div class="acoes"><button class="btn sec" type="button" id="demo">Usar tampa de demonstração</button></div>');
    el.querySelector('#demo').addEventListener('click', () => ir('t/' + S.CODIGO_DEMO, { substituir: true }));
  }
}

// Aceita o link de uma tampa: …/t/CODIGO (o QR do slide aponta pra /t/DEMO).
function codigoDaTampa(texto) {
  try {
    const m = new URL(texto.trim(), location.href).pathname.match(/\/t\/([A-Za-z0-9]+)\/?$/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

// Leitor de QR: usa o BarcodeDetector nativo (Android/Chrome) e, onde não existe (iPhone),
// o jsQR, carregado só quando a câmera abre.
async function criarLeitorQr() {
  if ('BarcodeDetector' in window) {
    try {
      const formatos = await window.BarcodeDetector.getSupportedFormats();
      if (formatos.includes('qr_code')) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        return async (video) => {
          const r = await detector.detect(video);
          return r.length ? r[0].rawValue : null;
        };
      }
    } catch {}
  }
  const { default: jsQR } = await import('jsqr');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return (video) => {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return null;
    // lê só o quadrado do meio, que é o que aparece na tela
    const lado = Math.min(vw, vh);
    const px = Math.min(lado, 640);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    ctx.drawImage(video, (vw - lado) / 2, (vh - lado) / 2, lado, lado, 0, 0, px, px);
    const r = jsQR(ctx.getImageData(0, 0, px, px).data, px, px, { inversionAttempts: 'dontInvert' });
    return r ? r.data : null;
  };
}

/* ---------- 3b. Enviar presente sem Web Share: /presentear (QR + copiar link) ---------- */

function telaPresentear() {
  const url = linkPresente();
  const rotulo = navigator.share ? 'Compartilhar' : 'Copiar link';

  const el = montar(
    `
    <div class="centro">
      <h1>Um Kold pra quem nunca provou</h1>
      <div class="qr-card">${qrSvg(url)}</div>
      <p class="link">${esc(url.replace(/^https?:\/\//, ''))}</p>
    </div>
    <div class="acoes"><button class="btn" type="button" id="compartilhar">${rotulo}</button></div>
  `,
    { voltar: '' },
  );

  const btn = el.querySelector('#compartilhar');
  btn.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Kold', text: TEXTO_CONVITE, url });
        S.marcarPresenteEnviado();
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // a pessoa fechou o menu
      }
    }
    const ok = await copiar(url);
    if (ok) S.marcarPresenteEnviado();
    btn.textContent = ok ? 'Link copiado ✓' : 'Copie o link acima';
    setTimeout(() => (btn.textContent = rotulo), 2200);
  });
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {}
  const ta = document.createElement('textarea');
  ta.value = texto;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, texto.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  ta.remove();
  return ok;
}

/* ---------- 4. Tela do amigo: /presente/:codigo (aceita ?de=Nome, opcional) ---------- */

function telaAmigo() {
  const de = (new URLSearchParams(location.search).get('de') || '').trim().slice(0, 24);

  intro();

  function intro() {
    montar(`
      <div class="centro">
        <div class="tampa-anim">${TAMPA}<span class="selo-mais">presente</span></div>
        <h1>Você ganhou um Kold</h1>
        <p class="sub">${de ? `${esc(de)} te deu de presente` : 'presente de um amigo que já provou'}</p>
        <p class="sub pequeno">Compre o seu na cantina e o valor volta no seu Pix.</p>
      </div>
      <div class="acoes"><button class="btn" type="button" id="seguir">Já comprei o meu</button></div>
    `).querySelector('#seguir').addEventListener('click', passoCpf);
  }

  function passoCpf() {
    const form = montar(
      `
      <div class="centro">
        <h1>Seu CPF</h1>
        <p class="sub">pra confirmar que é sua primeira compra</p>
        <input class="campo" id="cpf" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" maxlength="14" aria-label="CPF" />
        <p class="aviso">${CADEADO}<span><b>Modo demonstração</b>Qualquer CPF funciona. Ele não é salvo nem enviado: o site usa só o localStorage deste celular, apenas para visualização.</span></p>
      </div>
      <div class="acoes"><button class="btn" type="submit" disabled>Confirmar</button></div>
    `,
      { tag: 'form' },
    );
    form.noValidate = true;
    const input = form.querySelector('#cpf');
    const btn = form.querySelector('button');

    input.addEventListener('input', () => {
      input.value = formatarCpf(input.value);
      btn.disabled = soDigitos(input.value).length !== 11;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      // DEMO: aceita qualquer número com 11 dígitos (sem checar dígito verificador).
      const mascarado = cpfMascarado(input.value);
      input.value = ''; // o CPF não fica guardado em lugar nenhum
      input.placeholder = mascarado;
      input.disabled = true;
      input.blur();
      carregando(btn, 'Verificando…');
      // SIMULAÇÃO: não existe checagem real de primeira compra. Espera 1,2 s e aprova sempre.
      await esperar(1200);
      passoPix(mascarado);
    });
  }

  function passoPix(mascarado) {
    const form = montar(
      `
      <div class="centro">
        ${CHECK}
        <h1>Primeira compra confirmada</h1>
        <p class="sub mono">CPF ${mascarado}</p>
        <div class="pix">
          <p class="valor">R$ 12,50</p>
          <p class="sub">voltam no seu Pix</p>
          <input class="campo" id="pix" placeholder="Sua chave Pix" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Chave Pix" />
        </div>
        <p class="aviso aviso-pix">${CADEADO}<span><b>Modo demonstração</b>Qualquer chave serve: não tem formato e não precisa ser real. Nenhum Pix é enviado e nada é salvo, o site usa só o localStorage deste celular, para visualização.</span></p>
      </div>
      <div class="acoes"><button class="btn" type="submit" disabled>Receber R$ 12,50</button></div>
    `,
      { tag: 'form' },
    );
    form.noValidate = true;
    const input = form.querySelector('#pix');
    const btn = form.querySelector('button');
    input.addEventListener('input', () => (btn.disabled = input.value.trim().length === 0));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (btn.disabled) return;
      input.disabled = true;
      input.blur();
      carregando(btn, 'Enviando…');
      // SIMULAÇÃO: nenhum Pix é enviado de verdade e a chave não é guardada.
      await esperar(1000);
      sucesso();
    });
  }

  function sucesso() {
    montar(
      `
      <div class="centro">
        ${CHECK.replace('class="check"', 'class="check grande"')}
        <h1>Pix enviado!</h1>
        <p class="valor">R$ 12,50</p>
        <p class="sub">a caminho da sua conta</p>
      </div>
      <p class="slogan">gelado pra um, melhor pra dois.</p>
      <div class="acoes"><button class="btn" type="button" data-ir="">Voltar ao início</button></div>
    `,
      { voltar: '' },
    );
  }
}

/* ---------- 5. Passar ponto: /passar → /passar/:amigo ---------- */

function telaPassar() {
  const s = S.ler();
  const itens = s.amigos
    .map((a) => {
      const cheio = a.pontos >= S.META;
      const tag = cheio ? '<span class="tag ok">completa</span>' : a.pontos === S.META - 1 ? '<span class="tag">falta 1</span>' : '';
      return `
        <li><button class="amigo" type="button" data-amigo="${a.id}" ${cheio || s.pontos < 1 ? 'disabled' : ''}>
          <span class="av">${esc(a.nome[0])}</span>
          <span class="info"><span class="nome">${esc(a.nome)}</span><span class="barra"><i style="width:${(a.pontos / S.META) * 100}%"></i></span></span>
          ${tag}<span class="pts">${a.pontos}/${S.META}</span>
        </button></li>`;
    })
    .join('');

  const el = montar(
    `
    <div class="centro">
      <h1>Passar um ponto</h1>
      <p class="sub">${s.pontos > 0 ? `você tem ${s.pontos}` : 'você ainda não tem pontos'}</p>
      <ul class="amigos">${itens}</ul>
    </div>
  `,
    { voltar: '' },
  );
  el.querySelectorAll('[data-amigo]').forEach((b) => b.addEventListener('click', () => ir('passar/' + b.dataset.amigo)));
}

function telaConfirmarPasse(id) {
  const s = S.ler();
  const a = s.amigos.find((x) => x.id === id);
  if (!a || a.pontos >= S.META || s.pontos < 1) return ir('passar', { substituir: true });

  const el = montar(
    `
    <div class="centro">
      <span class="av grande">${esc(a.nome[0])}</span>
      <h1>1 ponto pra ${esc(a.nome)}?</h1>
      <div class="troca">
        <span>você <b>${s.pontos} → ${s.pontos - 1}</b></span>
        <span>${esc(a.nome)} <b>${a.pontos} → ${a.pontos + 1}</b></span>
      </div>
    </div>
    <div class="acoes"><button class="btn" type="button" id="ok">Passar ponto</button></div>
  `,
    { voltar: 'passar' },
  );
  el.querySelector('#ok').addEventListener('click', () => {
    const r = S.passarPonto(id);
    if (!r) return ir('passar', { substituir: true });
    flash = { tipo: 'passou', ...r };
    ir('', { substituir: true });
  });
}

/* ---------- Resetar demo: segurar o logo por 3 s ---------- */

let segurarTimer = null;
function soltar() {
  clearTimeout(segurarTimer);
  segurarTimer = null;
  logo.classList.remove('segurando');
}
logo.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  soltar();
  logo.classList.add('segurando');
  segurarTimer = setTimeout(() => {
    soltar();
    S.resetar();
    if (navigator.vibrate) navigator.vibrate(40);
    flash = { toast: 'Demo resetada' };
    ir('', { substituir: true });
  }, 3000);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => logo.addEventListener(ev, soltar));
logo.addEventListener('contextmenu', (e) => e.preventDefault());

render();
