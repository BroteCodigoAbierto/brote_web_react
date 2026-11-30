import BarraRespuesta from "../componentes/BarraRespuesta/BarraRespuesta.tsx";
import type { ParteRespuesta } from "../utilidades/actividades.ts";
import type { EstadoPregunta } from "./enVivo.ts";
import type { PropsEnVivo } from "./tipos.ts";

// Lo que se muestra en la barra al comprobar: la respuesta correcta al fallar y, en el grafo
// de commits, la explicación también al acertar.
export type MensajeResultado = {
  codigo?: string;
  detalle?: string;
  lineas?: ParteRespuesta[][];
};

type PropsBarraPregunta = {
  estado: Pick<EstadoPregunta<never>, "modo" | "comprobada" | "resultadoVisible">;
  enVivo?: Pick<PropsEnVivo, "bloqueada" | "puntos">;
  acierto: boolean;
  alFallar: MensajeResultado;
  alAcertar?: MensajeResultado;
  // ya hay una respuesta completa para comprobar
  lista: boolean;
  enfocar?: boolean;
  alComprobar: () => void;
  alContinuar: (acierto: boolean) => void;
};

// La barra inferior de una pregunta (docs/diseno.md, sección 6, "En vivo"). En una lección y a
// ritmo propio: "Comprobar" y después el resultado con "Continuar". En la clase guiada y el
// juego: "Respuesta enviada" sin botón hasta que se revela, y entonces el resultado sin
// "Continuar" (avanza el docente). En el examen: "Enviar respuesta" y "Respuesta guardada".
export default function BarraPregunta({
  estado: { modo, comprobada, resultadoVisible },
  enVivo,
  acierto,
  alFallar,
  alAcertar,
  lista,
  enfocar,
  alComprobar,
  alContinuar,
}: PropsBarraPregunta) {
  if (!comprobada && !resultadoVisible) {
    return (
      <BarraRespuesta
        estado="neutro"
        textoBoton={modo === "alTerminar" ? "Enviar respuesta" : "Comprobar"}
        deshabilitado={!lista || (enVivo?.bloqueada ?? false)}
        enfocar={enfocar}
        alPulsar={alComprobar}
      />
    );
  }

  if (!resultadoVisible) {
    return (
      <BarraRespuesta
        estado="neutro"
        titulo={modo === "alTerminar" ? "Respuesta guardada" : "Respuesta enviada"}
      />
    );
  }

  // revelada sin contestar: la correcta, nunca "¡Correcto!"
  const bien = comprobada && acierto;
  return (
    <BarraRespuesta
      estado={bien ? "correcto" : "incorrecto"}
      titulo={bien ? "¡Correcto!" : "Respuesta correcta:"}
      {...(bien ? alAcertar : alFallar)}
      puntos={enVivo?.puntos ?? undefined}
      {...(modo === "inmediata"
        ? { textoBoton: "Continuar", alPulsar: () => alContinuar(bien) }
        : {})}
    />
  );
}
