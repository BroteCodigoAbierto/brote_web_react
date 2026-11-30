import { useState } from "react";
import type { TipoActividad } from "../tipos/contrato.ts";
import type { PropsEnVivo, RespuestaDe, RetroalimentacionEnVivo } from "./tipos.ts";

// Lo que comparten las preguntas con la prop `enVivo` (F17; docs/diseno.md, sección 4,
// "Componentes de actividad"). Sin ella todo es como en una lección: `comprobar` muestra el
// resultado al momento.
export type EstadoPregunta<T extends TipoActividad> = {
  modo: RetroalimentacionEnVivo;
  // ya pulsó "Comprobar" (o ya la había contestado al volver a la sala)
  comprobada: boolean;
  // se ven los colores de correcto e incorrecto: en una lección al comprobar; en vivo, según
  // el modo (al revelar en la clase guiada y el juego; nunca en el examen)
  resultadoVisible: boolean;
  // no se puede elegir, escribir ni mover nada
  quieta: boolean;
  // revelada sin haberla contestado: se ve la correcta, pero no cuenta como acierto
  sinContestar: boolean;
  comprobar: (respuesta: RespuestaDe<T>) => void;
};

export function useEstadoPregunta<T extends TipoActividad>(
  enVivo: PropsEnVivo<T> | undefined,
): EstadoPregunta<T> {
  const [comprobada, setComprobada] = useState(() => (enVivo?.respuestaInicial ?? null) !== null);
  const modo = enVivo?.retroalimentacion ?? "inmediata";
  const revelada = modo === "alRevelar" && (enVivo?.revelada ?? false);
  const resultadoVisible = (comprobada && modo === "inmediata") || revelada;

  function comprobar(respuesta: RespuestaDe<T>) {
    if (comprobada) return;
    setComprobada(true);
    enVivo?.alResponder(respuesta);
  }

  return {
    modo,
    comprobada,
    resultadoVisible,
    quieta: comprobada || revelada || (enVivo?.bloqueada ?? false),
    sinContestar: revelada && !comprobada,
    comprobar,
  };
}
