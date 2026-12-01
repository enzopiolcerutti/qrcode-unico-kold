// Estado da demo. Fica só no localStorage DESTE celular: não existe backend.
// Cada aparelho que escaneia o QR começa com o mesmo estado (7/10 pontos),
// então várias pessoas da banca podem testar ao mesmo tempo sem interferir.

export const META = 10;
export const CODIGO_DEMO = 'DEMO';

const CHAVE = 'kold:demo:v1';

function estadoInicial() {
  return {
    pontos: 7,
    gratis: 0,
    amigos: [
      { id: 'ana', nome: 'Ana', pontos: 9 },
      { id: 'caio', nome: 'Caio', pontos: 6 },
      { id: 'bia', nome: 'Bia', pontos: 3 },
    ],
    presente: null, // código do link de presente, gerado uma vez
    presenteEnviado: false, // escanear libera 1 presente por pessoa, até ser enviado
  };
}

let memoria = null; // reserva caso o localStorage esteja bloqueado

const clonar = (s) => JSON.parse(JSON.stringify(s));
const valido = (s) => s && typeof s.pontos === 'number' && Array.isArray(s.amigos);

export function ler() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (valido(salvo)) return salvo;
  } catch {}
  return memoria ? clonar(memoria) : estadoInicial();
}

function salvar(s) {
  memoria = clonar(s);
  try {
    localStorage.setItem(CHAVE, JSON.stringify(s));
  } catch {}
}

export function resetar() {
  salvar(estadoInicial());
}

// Hoje só existe o código DEMO: fixo, igual pra todo mundo, escaneável infinitas vezes.
// O formato já aceita códigos únicos por tampa (ex.: /t/K7F3Q9).
export function normalizarCodigo(bruto) {
  return String(bruto).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || CODIGO_DEMO;
}

export function registrarTampa(codigo) {
  // FUTURO: para códigos únicos (codigo !== CODIGO_DEMO), perguntar ao backend se a
  // tampa existe e ainda não foi usada antes de dar o ponto. Sem validação por enquanto.
  const s = ler();
  const antes = s.pontos;
  const depois = antes + 1;
  const completou = depois >= META;
  if (completou) {
    s.pontos = 0;
    s.gratis += 1;
  } else {
    s.pontos = depois;
  }
  salvar(s);
  return { codigo, antes, depois: Math.min(depois, META), completou };
}

export function passarPonto(idAmigo) {
  const s = ler();
  const amigo = s.amigos.find((a) => a.id === idAmigo);
  if (!amigo || s.pontos < 1 || amigo.pontos >= META) return null;
  const antes = s.pontos;
  s.pontos -= 1;
  amigo.pontos += 1;
  salvar(s);
  return { antes, depois: s.pontos, nome: amigo.nome, completou: amigo.pontos >= META };
}

export function presentePendente() {
  return !ler().presenteEnviado;
}

export function marcarPresenteEnviado() {
  const s = ler();
  s.presenteEnviado = true;
  salvar(s);
}

export function codigoPresente() {
  const s = ler();
  if (!s.presente) {
    const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const n = crypto.getRandomValues(new Uint8Array(6));
    s.presente = Array.from(n, (x) => letras[x % letras.length]).join('');
    salvar(s);
  }
  return s.presente;
}
