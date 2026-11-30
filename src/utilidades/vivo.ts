import {
  ClipboardCheck,
  Flag,
  Footprints,
  Gamepad2,
  Pause,
  Play,
  Radio,
  Hourglass,
  type LucideIcon,
} from "lucide-react";
import type { MensajeResultado } from "../actividades/BarraPregunta.tsx";
import {
  CONSIGNA_POR_DEFECTO,
  PUNTOS_JUEGO,
  type Actividad,
  type EstadoSala,
  type ModoSala,
  type PasoSala,
} from "../tipos/contrato.ts";
import { textoConRespuestas, textoOpcion } from "./actividades.ts";
import { desofuscar } from "./ofuscacion.ts";
import {
  detalleClasificar,
  detalleOrdenar,
  detalleParejas,
  solucionBanco,
  textoConFichas,
} from "./relacionar.ts";

// Lo que comparten las pantallas del aula en vivo (spec F17; docs/diseno.md, sección 4,
// "TarjetaSala" y "Aula en vivo del docente").

export const ICONO_MODO: Record<ModoSala, LucideIcon> = {
  claseGuiada: Radio,
  juego: Gamepad2,
  ritmoPropio: Footprints,
  examen: ClipboardCheck,
};

// Lo que explica cada modo al armar la sala.
export const DESCRIPCION_MODO: Record<ModoSala, string> = {
  claseGuiada: "Tú llevas el ritmo: todos ven el mismo paso y tú revelas cada respuesta.",
  juego: "Como la clase guiada, con tiempo, puntos por rapidez y tabla de posiciones.",
  ritmoPropio: "Cada quien avanza solo y ve al momento si acertó.",
  examen: "Cada quien avanza solo, con tiempo, y no ve si acertó hasta que termines la sala.",
};

export const NOMBRE_ESTADO_SALA: Record<EstadoSala, string> = {
  espera: "En espera",
  enCurso: "En curso",
  pausada: "En pausa",
  terminada: "Terminada",
};

export const TONO_ESTADO_SALA: Record<EstadoSala, "neutro" | "primario" | "acento"> = {
  espera: "neutro",
  enCurso: "primario",
  pausada: "acento",
  terminada: "neutro",
};

export const ICONO_ESTADO_SALA: Record<EstadoSala, LucideIcon> = {
  espera: Hourglass,
  enCurso: Play,
  pausada: Pause,
  terminada: Flag,
};

export function esRitmoPropio(modo: ModoSala): boolean {
  return modo === "ritmoPropio" || modo === "examen";
}

export const DIGITOS_CODIGO = 6;

// Solo dígitos y a lo sumo 6: quita lo demás al escribir o pegar ("482 913" → "482913").
export function limpiarCodigo(texto: string): string {
  return texto.replace(/\D/g, "").slice(0, DIGITOS_CODIGO);
}

// "482 913": el código en dos grupos, más fácil de leer en voz alta.
export function codigoEnGrupos(codigo: string): string {
  return `${codigo.slice(0, 3)} ${codigo.slice(3)}`;
}

// El enlace para entrar: la web abre la sala con /vivo/{código}.
export function enlaceSala(codigo: string): string {
  return `${window.location.origin}/vivo/${codigo}`;
}

export function enlaceSinProtocolo(enlace: string): string {
  return enlace.replace(/^https?:\/\//, "");
}

// La actividad ya en claro, o null si no se pudo desofuscar o no es un objeto con tipo.
export function leerActividad(ofuscada: string, clave: string): Actividad | null {
  try {
    const actividad = JSON.parse(desofuscar(ofuscada, clave)) as unknown;
    if (typeof actividad !== "object" || actividad === null || !("tipo" in actividad)) return null;
    return actividad as Actividad;
  } catch {
    return null;
  }
}

// El inicio de lo que se pregunta (como resumenActividad del backend).
export function resumenActividad(actividad: Actividad, largo = 80): string {
  let texto: string;
  switch (actividad.tipo) {
    case "opcionMultiple":
    case "preguntaAbierta":
      texto = actividad.pregunta;
      break;
    case "completarEspacios":
      texto = actividad.texto;
      break;
    case "emparejar":
    case "clasificar":
    case "bancoPalabras":
      texto = actividad.consigna ?? CONSIGNA_POR_DEFECTO[actividad.tipo];
      break;
    case "ordenar":
    case "retoCodigo":
    case "terminalSimulada":
    case "grafoCommits":
      texto = actividad.consigna;
      break;
    case "teoria":
      texto = actividad.titulo ?? actividad.texto;
      break;
    case "tarjeta":
      texto = actividad.frente;
      break;
    case "escucharRepetir":
      texto = actividad.frase;
      break;
  }
  const limpio = texto.replace(/\s+/g, " ").trim();
  const letras = Array.from(limpio);
  return letras.length > largo ? `${letras.slice(0, largo - 1).join("")}…` : limpio;
}

// La consigna completa, para el proyector. Completar espacios muestra su texto con "___".
export function consignaDe(actividad: Actividad): string {
  return resumenActividad(actividad, 400);
}

// La respuesta correcta en texto, para la distribución revelada (como la barra de respuesta).
export function respuestaCorrecta(actividad: Actividad): MensajeResultado {
  switch (actividad.tipo) {
    case "opcionMultiple": {
      const opcion = actividad.opciones[actividad.correcta];
      if (!opcion) return {};
      return "imagen" in opcion
        ? { lineas: [[{ imagen: opcion.imagen }]] }
        : { detalle: textoOpcion(opcion) };
    }
    case "completarEspacios":
      return { detalle: textoConRespuestas(actividad) };
    case "emparejar":
      return detalleParejas(actividad, []);
    case "clasificar":
      return detalleClasificar(
        actividad,
        actividad.elementos.map(() => null),
      );
    case "ordenar":
      return detalleOrdenar(actividad);
    case "bancoPalabras":
      return { detalle: textoConFichas(actividad, solucionBanco(actividad, [])) };
    case "grafoCommits":
      return { codigo: actividad.commits[actividad.respuesta]?.nombre };
    case "terminalSimulada":
      return { codigo: actividad.comandos[0] };
    default:
      return {};
  }
}

// "Pregunta {n} de {t}": las preguntas hasta este paso, sin las saltadas.
export function numeroPregunta(pasos: PasoSala[], indice: number): number {
  return pasos
    .slice(0, indice + 1)
    .filter((p) => p.tipo === "actividad" && p.uso === "pregunta" && !p.saltado).length;
}

// El bono de racha de la última pregunta del juego (spec F17, "Juego"): 100 por cada acierto
// anterior de la racha, hasta 500.
export function bonoRacha(racha: number): number {
  return Math.min(PUNTOS_JUEGO.bonoRacha * Math.max(0, racha - 1), PUNTOS_JUEGO.bonoRachaMax);
}

// Un paso de la línea de tiempo mientras se arma la sala. `tiempo`: en segundos, null sin
// límite o "sala" para usar el de toda la sala.
export type TiempoPaso = number | null | "sala";

export type PasoEnArmado =
  | { id: string; tipo: "diapositiva"; pagina: number }
  | {
      id: string;
      tipo: "actividad";
      idCurso: string;
      idLeccion: string;
      tituloLeccion: string;
      indiceActividad: number;
      actividad: Actividad;
      tiempo: TiempoPaso;
    };

// Los tiempos por pregunta que se pueden elegir, en segundos.
export const TIEMPOS_PREGUNTA = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300] as const;

export function textoTiempo(segundos: number): string {
  if (segundos < 60) return `${segundos} s`;
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return resto === 0 ? `${minutos} min` : `${minutos} min ${resto} s`;
}
