// Exportar a CSV (F16: el avance de un aula; F17: los resultados de una sala). Con BOM, para
// que una hoja de cálculo lea bien los acentos.

export type CeldaCsv = string | number;

// Un texto que empieza con =, +, - o @ lo interpretaría una hoja de cálculo como fórmula; los
// nombres de cuenta los escribe cualquiera, así que se le antepone un apóstrofo.
export function escaparCsv(valor: CeldaCsv): string {
  if (typeof valor === "number") return String(valor);
  const texto = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
  if (/[",\n\r]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`;
  return texto;
}

export function textoCsv(encabezados: string[], filas: CeldaCsv[][]): string {
  const lineas = [encabezados, ...filas].map((fila) => fila.map(escaparCsv).join(","));
  return `\uFEFF${lineas.join("\n")}`;
}

export function descargarCsv(nombreArchivo: string, encabezados: string[], filas: CeldaCsv[][]) {
  const blob = new Blob([textoCsv(encabezados, filas)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(url);
}
