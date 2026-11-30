import { useState } from "react";
import PanelTerminal from "../../componentes/PanelTerminal/PanelTerminal.tsx";
import { useEnfocarAlMontar } from "../../hooks/useEnfocarAlMontar.ts";
import { comandoAceptado } from "../../utilidades/codigo.ts";
import BarraPregunta from "../BarraPregunta.tsx";
import comun from "../comun.module.css";
import { useEstadoPregunta } from "../enVivo.ts";
import type { PropsActividad } from "../tipos.ts";

// Terminal simulada (spec F12): escribe un comando y Enter (o "Comprobar") lo compara con
// los aceptados. Un solo intento. No se ejecuta nada: si falla, la terminal no inventa una
// salida, y la barra muestra el primer comando aceptado y la pista. Desde F17, también en vivo.
export default function TerminalSimulada({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"terminalSimulada">) {
  const [comando, setComando] = useState(() => enVivo?.respuestaInicial?.comando ?? "");
  const pregunta = useEstadoPregunta(enVivo);
  const { quieta, resultadoVisible } = pregunta;
  const inicio = useEnfocarAlMontar<HTMLHeadingElement>();
  const acerto = comandoAceptado(comando, actividad.comandos);

  function escribir(valor: string) {
    if (quieta) return;
    setComando(valor);
    alInteractuar();
  }

  function comprobar() {
    if (quieta || comando.trim() === "") return;
    pregunta.comprobar({ tipo: "terminalSimulada", comando });
  }

  return (
    <div className={comun.actividad}>
      <h2 ref={inicio} tabIndex={-1} className={comun.consigna}>
        {actividad.consigna}
      </h2>
      <PanelTerminal
        salidaPrevia={actividad.salidaPrevia}
        carpeta={actividad.carpeta}
        comando={comando}
        alCambiar={escribir}
        alEnviar={comprobar}
        soloLectura={quieta}
        salida={
          resultadoVisible && pregunta.comprobada && acerto ? actividad.salidaAcierto : undefined
        }
      />
      <BarraPregunta
        estado={pregunta}
        enVivo={enVivo}
        acierto={acerto}
        alFallar={{ codigo: actividad.comandos[0], detalle: actividad.pista }}
        lista={comando.trim() !== ""}
        alComprobar={comprobar}
        alContinuar={(bien) => alTerminar(bien ? "acierto" : "fallo")}
      />
    </div>
  );
}
