import type { RespuestaActividad, ResultadoRespuesta } from "../../tipos/contrato.ts";

// Las respuestas en vuelo de la vista del participante (brote_specs, plan de F17, "Estado"): se
// reintentan hasta que el servidor confirme o diga que no (tarde, otra respuesta, pausa...).

export type Envio = {
  respuesta: RespuestaActividad;
  estado: "enviando" | "confirmada" | "rechazada";
  resultado: ResultadoRespuesta | null;
  mensaje: string | null;
  // sube con cada rechazo: la actividad vuelve a empezar sin esa respuesta
  rechazos: number;
};

export type Envios = Record<number, Envio>;

export type AccionEnvio =
  | { tipo: "enviar"; indicePaso: number; respuesta: RespuestaActividad }
  | { tipo: "confirmar"; indicePaso: number; resultado: ResultadoRespuesta }
  | { tipo: "rechazar"; indicePaso: number; mensaje: string };

export function reducirEnvios(envios: Envios, accion: AccionEnvio): Envios {
  const actual = envios[accion.indicePaso];
  switch (accion.tipo) {
    case "enviar":
      return {
        ...envios,
        [accion.indicePaso]: {
          respuesta: accion.respuesta,
          estado: "enviando",
          resultado: null,
          mensaje: null,
          rechazos: actual?.rechazos ?? 0,
        },
      };
    case "confirmar":
      if (!actual) return envios;
      return {
        ...envios,
        [accion.indicePaso]: { ...actual, estado: "confirmada", resultado: accion.resultado },
      };
    case "rechazar":
      if (!actual) return envios;
      return {
        ...envios,
        [accion.indicePaso]: {
          ...actual,
          estado: "rechazada",
          mensaje: accion.mensaje,
          rechazos: actual.rechazos + 1,
        },
      };
  }
}
