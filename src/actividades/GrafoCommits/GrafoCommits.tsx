import { useState } from "react";
import DiagramaCommits from "../../componentes/DiagramaCommits/DiagramaCommits.tsx";
import { useEnfocarAlMontar } from "../../hooks/useEnfocarAlMontar.ts";
import BarraPregunta from "../BarraPregunta.tsx";
import comun from "../comun.module.css";
import { useEstadoPregunta } from "../enVivo.ts";
import type { PropsActividad } from "../tipos.ts";

// Grafo de commits (spec F12): elige un commit, como una opción. Sin las teclas 1 a 9: los
// commits se recorren con Tab y se eligen con Enter o la barra espaciadora. Desde F17, también en
// vivo.
export default function GrafoCommits({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"grafoCommits">) {
  const [elegido, setElegido] = useState<number | null>(
    () => enVivo?.respuestaInicial?.elegido ?? null,
  );
  const pregunta = useEstadoPregunta(enVivo);
  const { quieta, resultadoVisible } = pregunta;
  const inicio = useEnfocarAlMontar<HTMLHeadingElement>();
  const acerto = elegido === actividad.respuesta;

  function elegir(indice: number) {
    if (quieta) return;
    setElegido(indice);
    alInteractuar();
  }

  return (
    <div className={comun.actividad}>
      <h2 ref={inicio} tabIndex={-1} className={comun.consigna}>
        {actividad.consigna}
      </h2>
      <DiagramaCommits
        actividad={actividad}
        elegido={elegido}
        comprobado={resultadoVisible}
        deshabilitado={quieta}
        alElegir={elegir}
      />
      <BarraPregunta
        estado={pregunta}
        enVivo={enVivo}
        acierto={acerto}
        alFallar={{
          codigo: actividad.commits[actividad.respuesta]?.nombre,
          detalle: actividad.explicacion,
        }}
        alAcertar={{ detalle: actividad.explicacion }}
        lista={elegido !== null}
        alComprobar={() => {
          if (elegido !== null) pregunta.comprobar({ tipo: "grafoCommits", elegido });
        }}
        alContinuar={(bien) => alTerminar(bien ? "acierto" : "fallo")}
      />
    </div>
  );
}
