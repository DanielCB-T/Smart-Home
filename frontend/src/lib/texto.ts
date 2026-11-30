// Distancia de Levenshtein: cuántas letras hay que cambiar para pasar de un texto a otro.
export function distancia(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  let fila = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= y.length; j++) {
      const costo = x[i - 1] === y[j - 1] ? 0 : 1;
      nueva[j] = Math.min(nueva[j - 1] + 1, fila[j] + 1, fila[j - 1] + costo);
    }
    fila = nueva;
  }
  return fila[y.length];
}

// Nombres de dispositivo cercanos al que se escribió, para sugerir una corrección.
export function parecidos(buscado: string, candidatos: string[], maximo = 2): string[] {
  return candidatos
    .map(c => ({ c, d: distancia(buscado, c) }))
    .filter(({ d }) => d <= Math.max(2, Math.floor(buscado.length / 3)))
    .sort((a, b) => a.d - b.d)
    .slice(0, maximo)
    .map(({ c }) => c);
}
