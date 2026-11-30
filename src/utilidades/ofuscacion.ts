// La actividad de cada paso llega ofuscada con la clave del participante (brote_specs,
// decisión 0021, punto 6). Es la copia exacta de src/servicios/vivo/ofuscacion.ts del backend:
// el texto en UTF-8, XOR byte a byte con la secuencia de mulberry32 sembrada con el FNV-1a de
// 32 bits de la clave (un número por byte, su byte bajo), y en base64. No es cifrado: solo
// evita que la respuesta se vea a simple vista en la red. Los ejemplos de abajo son los de
// ofuscacion.prueba.ts del backend.
//
//   desofuscar("fEw8qYPtIiqyYdNxLokXBSQ2jwTn8IH/Nr8Cd/NcmHkj", "f0fedcad811a460904f04fceaf71307b")
//     → 'Hola, ñandú 👋 {"correcta":2}'
//   desofuscar("tK+D9N0cm79R23zaMS2mAm0rrdxhjFJOYg==", "0123456789abcdef0123456789abcdef")
//     → '{"tipo":"opcionMultiple"}'

function semillaDe(clave: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < clave.length; i++) {
    hash ^= clave.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// mulberry32, de Tommy Ettinger (dominio público)
function aplicarSecuencia(bytes: Uint8Array, clave: string): Uint8Array {
  let estado = semillaDe(clave);
  const salida = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    salida[i] = (bytes[i] ?? 0) ^ ((t ^ (t >>> 14)) & 0xff);
  }
  return salida;
}

function deBase64(texto: string): Uint8Array {
  const binario = atob(texto);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function aBase64(bytes: Uint8Array): string {
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario);
}

export function ofuscar(texto: string, clave: string): string {
  return aBase64(aplicarSecuencia(new TextEncoder().encode(texto), clave));
}

// Lanza si el texto no es base64 o el resultado no es UTF-8 válido.
export function desofuscar(ofuscado: string, clave: string): string {
  return new TextDecoder("utf-8", { fatal: true }).decode(
    aplicarSecuencia(deBase64(ofuscado), clave),
  );
}
