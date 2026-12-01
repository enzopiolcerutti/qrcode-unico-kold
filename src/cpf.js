// CPF: só validação de FORMATO (dígitos verificadores). Nada é consultado em lugar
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

export function cpfValido(v) {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digito = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

// 529.982.247-25 → ***.982.247-**
export function cpfMascarado(v) {
  const d = soDigitos(v);
  return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
}
