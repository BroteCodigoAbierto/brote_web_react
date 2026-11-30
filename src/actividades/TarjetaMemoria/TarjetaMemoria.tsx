import { RotateCw } from "lucide-react";
import { useState } from "react";
import BarraRespuesta from "../../componentes/BarraRespuesta/BarraRespuesta.tsx";
import TarjetaVolteable from "../../componentes/TarjetaVolteable/TarjetaVolteable.tsx";
import { useEnfocarAlMontar } from "../../hooks/useEnfocarAlMontar.ts";
import comun from "../comun.module.css";
import type { PropsActividad } from "../tipos.ts";

// Tarjeta de memoria (spec F03): se voltea las veces que quiera; "Continuar"
// se habilita al voltearla por primera vez. No se califica. Desde F17, en vivo a ritmo del
// docente la voltea el docente para todos y no tiene barra.
export default function TarjetaMemoria({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"tarjeta">) {
  const [volteadaPropia, setVolteada] = useState(false);
  const [yaVolteada, setYaVolteada] = useState(false);
  const inicio = useEnfocarAlMontar<HTMLHeadingElement>();
  const delDocente = enVivo !== undefined && enVivo.retroalimentacion !== "inmediata";
  const volteada = delDocente ? enVivo.volteada : volteadaPropia;

  function voltear() {
    if (delDocente) return;
    setVolteada((antes) => !antes);
    if (!yaVolteada) {
      setYaVolteada(true);
      alInteractuar();
    }
  }

  return (
    <div className={comun.actividad}>
      <h2 ref={inicio} tabIndex={-1} className="oculto">
        Tarjeta de memoria
      </h2>
      <TarjetaVolteable
        frente={actividad.frente}
        reverso={actividad.reverso}
        volteada={volteada}
        alVoltear={voltear}
      />
      {!yaVolteada && !delDocente && (
        <p className={comun.indicacion}>
          <RotateCw aria-hidden="true" />
          Toca la tarjeta para voltearla
        </p>
      )}
      {!delDocente && (
        <BarraRespuesta
          estado="neutro"
          textoBoton="Continuar"
          deshabilitado={!yaVolteada}
          alPulsar={() => alTerminar("sinCalificar")}
        />
      )}
    </div>
  );
}
