import { URL_API } from "../config.ts";
import {
  MENSAJES_VIVO,
  type CuerpoAccionParticipante,
  type CuerpoAvanzar,
  type CuerpoCrearSala,
  type CuerpoOrden,
  type CuerpoRespuestaEnVivo,
  type RespuestaError,
  type RespuestaPresentacion,
  type RespuestaPresentaciones,
  type RespuestaRespuestaEnVivo,
  type RespuestaSala,
  type RespuestaSalas,
  type RespuestaUnirse,
  type ResultadosSala,
  type VistaSala,
} from "../tipos/contrato.ts";
import { ErrorHttp, MENSAJE_SIN_SERVIDOR, pedir } from "./api.ts";

// El aula en vivo (spec F17; brote_specs, contracts/api.md de F17). Todo vive bajo /vivo y
// responde 404 con MENSAJES_VIVO.noDisponible si la instancia no lo tiene encendido.

const RUTA = "/vivo";

function rutaSala(idSala: string): string {
  return `${RUTA}/salas/${encodeURIComponent(idSala)}`;
}

// El canal del proyector: el docente abre dos streams, el del panel y el de la ventana del
// proyector, y uno nuevo del mismo canal cierra el anterior.
export type CanalSala = "panel" | "proyector";

function conCanal(ruta: string, canal: CanalSala): string {
  return canal === "proyector" ? `${ruta}?canal=proyector` : ruta;
}

// --- Presentaciones ------------------------------------------------------------------------

// El PDF crudo, con las páginas que contó pdf.js al leerlo.
export function subirPresentacion(archivo: Blob, titulo: string, paginas: number) {
  const consulta = new URLSearchParams({ titulo, paginas: String(paginas) });
  return pedir<RespuestaPresentacion>(`${RUTA}/presentaciones?${consulta.toString()}`, {
    method: "POST",
    body: archivo,
    headers: { "Content-Type": "application/pdf" },
  });
}

export function traerPresentaciones() {
  return pedir<RespuestaPresentaciones>(`${RUTA}/presentaciones`);
}

export function borrarPresentacion(idPresentacion: string) {
  return pedir<void>(`${RUTA}/presentaciones/${encodeURIComponent(idPresentacion)}`, {
    method: "DELETE",
  });
}

// Los bytes del PDF, con la cookie de la sesión, para dárselos a pdf.js.
export async function traerArchivoPresentacion(idPresentacion: string): Promise<Uint8Array> {
  const respuesta = await fetch(
    `${URL_API}${RUTA}/presentaciones/${encodeURIComponent(idPresentacion)}/archivo`,
    { credentials: "include" },
  );
  if (!respuesta.ok) throw new ErrorHttp(respuesta.status, null);
  return new Uint8Array(await respuesta.arrayBuffer());
}

// --- Salas ---------------------------------------------------------------------------------

export function crearSala(cuerpo: CuerpoCrearSala) {
  return pedir<RespuestaSala>(`${RUTA}/salas`, { method: "POST", body: JSON.stringify(cuerpo) });
}

export function traerSalas() {
  return pedir<RespuestaSalas>(`${RUTA}/salas`);
}

export function borrarSala(idSala: string) {
  return pedir<void>(rutaSala(idSala), { method: "DELETE" });
}

export function unirseASala(codigo: string) {
  return pedir<RespuestaUnirse>(`${RUTA}/unirse`, {
    method: "POST",
    body: JSON.stringify({ codigo }),
  });
}

// La foto de la sala: al entrar y en el sondeo de respaldo.
export function traerVistaSala(idSala: string) {
  return pedir<VistaSala>(`${rutaSala(idSala)}/vista`, { cache: "no-store" });
}

export function urlEventosSala(idSala: string, canal: CanalSala = "panel"): string {
  return URL_API + conCanal(`${rutaSala(idSala)}/eventos`, canal);
}

export function mandarOrden(idSala: string, cuerpo: CuerpoOrden) {
  return pedir<{ version: number }>(`${rutaSala(idSala)}/ordenes`, {
    method: "POST",
    body: JSON.stringify(cuerpo),
  });
}

export function accionSobreParticipante(
  idSala: string,
  idUsuario: string,
  cuerpo: CuerpoAccionParticipante,
) {
  return pedir<{ version: number }>(
    `${rutaSala(idSala)}/participantes/${encodeURIComponent(idUsuario)}`,
    { method: "POST", body: JSON.stringify(cuerpo) },
  );
}

export function mandarRespuesta(idSala: string, cuerpo: CuerpoRespuestaEnVivo) {
  return pedir<RespuestaRespuestaEnVivo>(`${rutaSala(idSala)}/respuestas`, {
    method: "POST",
    body: JSON.stringify(cuerpo),
  });
}

export function avanzarEnSala(idSala: string, cuerpo: CuerpoAvanzar) {
  return pedir<{ version: number }>(`${rutaSala(idSala)}/avanzar`, {
    method: "POST",
    body: JSON.stringify(cuerpo),
  });
}

export function traerResultadosSala(idSala: string) {
  return pedir<ResultadosSala>(`${rutaSala(idSala)}/resultados`);
}

// Las imágenes de las actividades de una sala: la sala las sirve aunque el curso no se pueda
// ver de otra forma (un borrador del docente).
export function urlImagenesSala(idSala: string): string {
  return `${URL_API}${rutaSala(idSala)}/imagenes`;
}

// --- Errores -------------------------------------------------------------------------------

// El mensaje del servidor (4xx) o, sin red o con un 5xx, que no hay conexión.
export function leerErrorVivo(error: unknown): string {
  if (error instanceof ErrorHttp && error.estado < 500) {
    const cuerpo = error.cuerpo as Partial<RespuestaError> | null;
    if (cuerpo?.error) return cuerpo.error;
  }
  return MENSAJE_SIN_SERVIDOR;
}

// Un error que no se arregla reintentando: la sala no existe, no es suya, lo expulsaron...
export function esErrorDefinitivo(error: unknown): boolean {
  return error instanceof ErrorHttp && error.estado >= 400 && error.estado < 500;
}

export function esMensaje(error: unknown, mensaje: string): boolean {
  if (!(error instanceof ErrorHttp)) return false;
  const cuerpo = error.cuerpo as Partial<RespuestaError> | null;
  return cuerpo?.error === mensaje;
}

export function esNoDisponibleVivo(error: unknown): boolean {
  return error instanceof ErrorHttp && esMensaje(error, MENSAJES_VIVO.noDisponible);
}
