// El tiempo de una sala en vivo lo lleva el servidor (spec F17, "Validaciones"): las horas de
// cierre llegan absolutas, en ms desde la época, y cada foto trae `ahora`, la hora del
// servidor. Con el desfase, todos ven el mismo tiempo restante aunque su reloj esté mal puesto.

// hora del servidor − hora del dispositivo, al recibir una foto
export function desfaseDe(ahoraServidor: number, recibidaEn: number = Date.now()): number {
  return ahoraServidor - recibidaEn;
}

export function horaServidor(desfase: number, ahoraLocal: number = Date.now()): number {
  return ahoraLocal + desfase;
}

// Lo que falta para `terminaEn`. En pausa, el reloj se queda donde estaba al pausar.
export function restanteMs(
  terminaEn: number,
  desfase: number,
  pausadaEn: number | null,
  ahoraLocal: number = Date.now(),
): number {
  const referencia = pausadaEn ?? horaServidor(desfase, ahoraLocal);
  return Math.max(0, terminaEn - referencia);
}

// "0:12", "12:30" o "1:05:00": con segundos enteros hacia arriba, así 0:00 es que ya acabó.
export function formatoReloj(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  const ss = String(segundos).padStart(2, "0");
  if (horas > 0) return `${horas}:${String(minutos).padStart(2, "0")}:${ss}`;
  return `${minutos}:${ss}`;
}

// "Quedan 12 segundos" o, desde un minuto, "Quedan 12 minutos" (redondeado hacia arriba).
export function textoRestante(ms: number): string {
  const segundos = Math.ceil(ms / 1000);
  if (segundos < 60) {
    return segundos === 1 ? "Queda 1 segundo" : `Quedan ${segundos} segundos`;
  }
  const minutos = Math.ceil(segundos / 60);
  return minutos === 1 ? "Queda 1 minuto" : `Quedan ${minutos} minutos`;
}
