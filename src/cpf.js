// CPF na demo: aceita qualquer número de 11 dígitos. Nada é consultado em lugar
// nenhum, e o CPF nunca é salvo: só a versão mascarada aparece na tela.

export const soDigitos = (v) => String(v).replace(/\D/g, '').slice(0, 11);

export function formatarCpf(v) {
  const d = soDigitos(v);
  let out = d.slice(0, 3);
  if (d.length > 3) out += '.' + d.slice(3, 6);
  if (d.length > 6) out += '.' + d.slice(6, 9);
  if (d.length > 9) out += '-' + d.slice(9, 11);
  return out;
}

// 529.982.247-25 → ***.982.247-**
export function cpfMascarado(v) {
  const d = soDigitos(v);
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}
