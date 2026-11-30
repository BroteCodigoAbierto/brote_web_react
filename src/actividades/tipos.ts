import type { ComponentType } from "react";
import type { Actividad, RespuestaActividad, TipoActividad } from "../tipos/contrato.ts";

// Lo que comparten todos los componentes de actividad (brote_specs, research de
// F03, punto 7). El reproductor no sabe nada de ningún tipo: le pasa la
// actividad a su componente y recibe el resultado.

// "sinCalificar": teoría y tarjetas, que no cuentan como preguntas.
export type ResultadoActividad = "acierto" | "fallo" | "sinCalificar";

// Lo que manda una pregunta en vivo; en la teoría y la tarjeta, nada (never).
export type RespuestaDe<T extends TipoActividad> = Extract<RespuestaActividad, { tipo: T }>;

// Cuándo ve el participante si acertó (docs/diseno.md, sección 4, "Componentes de actividad"):
// "inmediata" a ritmo propio, como en una lección; "alRevelar" en la clase guiada y el juego;
// "alTerminar" en el examen, que nunca lo muestra.
export type RetroalimentacionEnVivo = "inmediata" | "alRevelar" | "alTerminar";

// F17: la actividad dentro de una sala en vivo. Sin ella, cada actividad se porta como siempre.
export type PropsEnVivo<T extends TipoActividad = TipoActividad> = {
  retroalimentacion: RetroalimentacionEnVivo;
  // el docente reveló la respuesta (o, en el juego, se cerró la pregunta)
  revelada: boolean;
  // en pausa o sin tiempo: no se puede elegir, escribir ni mover nada
  bloqueada: boolean;
  // ya la contestó (al volver a la sala): empieza enviada, con esa respuesta
  respuestaInicial: RespuestaDe<T> | null;
  // al pulsar "Comprobar" ("Enviar respuesta" en el examen)
  alResponder: (respuesta: RespuestaDe<T>) => void;
  // la tarjeta, como la volteó el docente
  volteada: boolean;
  // juego: lo que ganó en esta pregunta, al revelar
  puntos: { ganados: number; racha: number } | null;
};

export type PropsActividad<T extends TipoActividad> = {
  actividad: Extract<Actividad, { tipo: T }>;
  // la primera vez que elige, escribe o voltea algo (para confirmar al salir)
  alInteractuar: () => void;
  // al pulsar "Continuar"
  alTerminar: (resultado: ResultadoActividad) => void;
  enVivo?: PropsEnVivo<T>;
};

// Lo que sabe de cualquier actividad quien la muestra. TypeScript no relaciona el
// tipo de la actividad con el de su componente.
export type ComponenteActividad = ComponentType<{
  actividad: Actividad;
  alInteractuar: () => void;
  alTerminar: (resultado: ResultadoActividad) => void;
  enVivo?: PropsEnVivo;
}>;

// El editor (brote_specs, research de F05, punto 8). Mientras se edita, cada
// actividad es un borrador: una actividad a medias no cabe en el contrato.

// Mensaje por campo; sin errores, la actividad está completa.
export type ErroresBorrador = Record<string, string>;

// Una fila de un borrador. El id solo distingue filas entre sí: no viaja.
export type FilaTexto = {
  id: string;
  texto: string;
};

export type PropsFormularioActividad<B> = {
  borrador: B;
  alCambiar: (borrador: B) => void;
  // vacío hasta el primer intento de guardar
  errores: ErroresBorrador;
  // para los id de los campos
  idBase: string;
  deshabilitado: boolean;
};

export type EditorActividad<T extends TipoActividad, B> = {
  crearBorrador: () => B;
  aBorrador: (actividad: Extract<Actividad, { tipo: T }>) => B;
  // solo con un borrador sin errores; quita lo opcional que quedó vacío
  aActividad: (borrador: B) => Extract<Actividad, { tipo: T }>;
  validar: (borrador: B) => ErroresBorrador;
  // el inicio del texto, para el bloque de la secuencia
  resumen: (borrador: B) => string;
  Formulario: ComponentType<PropsFormularioActividad<B>>;
};
