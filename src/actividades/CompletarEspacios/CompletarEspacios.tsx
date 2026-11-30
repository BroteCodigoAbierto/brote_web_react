import { Fragment, useState, type FormEvent, type KeyboardEvent } from "react";
import CampoEspacio, { type EstadoEspacio } from "../../componentes/CampoEspacio/CampoEspacio.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import { esAceptada, partirEnEspacios, textoConRespuestas } from "../../utilidades/actividades.ts";
import { useAmbito } from "../ambito.ts";
import BarraPregunta from "../BarraPregunta.tsx";
import comun from "../comun.module.css";
import { useEstadoPregunta } from "../enVivo.ts";
import type { PropsActividad } from "../tipos.ts";
import estilos from "./CompletarEspacios.module.css";

// Completar espacios (spec F03): se escribe en cada espacio y se acepta
// cualquiera de sus respuestas, sin importar mayúsculas, acentos ni espacios
// de más. Se acierta solo si todos los espacios son correctos. Desde F17, también en vivo.
export default function CompletarEspacios({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"completarEspacios">) {
  const { espacios } = actividad;
  const enRecuadro = useAmbito() !== null;
  const trozos = partirEnEspacios(actividad.texto);
  const [valores, setValores] = useState<string[]>(() =>
    espacios.map((_, i) => enVivo?.respuestaInicial?.textos[i] ?? ""),
  );
  const estado = useEstadoPregunta(enVivo);
  const { quieta, resultadoVisible } = estado;
  const correctos = valores.map((valor, i) => esAceptada(valor, espacios[i] ?? { aceptadas: [] }));
  const completo = valores.every((valor) => valor.trim() !== "");
  const acerto = correctos.every(Boolean);

  function cambiar(indice: number, valor: string) {
    if (quieta) return;
    setValores((antes) => antes.map((anterior, i) => (i === indice ? valor : anterior)));
    alInteractuar();
  }

  function comprobar() {
    if (!completo || quieta) return;
    estado.comprobar({ tipo: "completarEspacios", textos: valores });
  }

  // Enter en cualquier espacio es "Comprobar". Con dos o más campos y sin
  // botón de enviar, el navegador no envía el formulario solo.
  function manejarEnvio(evento: FormEvent) {
    evento.preventDefault();
    comprobar();
  }

  function manejarTecla(evento: KeyboardEvent<HTMLFormElement>) {
    if (evento.key !== "Enter" || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    comprobar();
  }

  function estadoDe(indice: number): EstadoEspacio {
    if (!resultadoVisible) return "normal";
    return correctos[indice] ? "correcto" : "incorrecto";
  }

  return (
    <div className={comun.actividad}>
      {/* aquí el foco va directo al primer espacio */}
      <h2 className="oculto">Completa los espacios</h2>
      <Superficie className={comun.panel}>
        <form className={estilos.texto} onSubmit={manejarEnvio} onKeyDown={manejarTecla}>
          {trozos.map((trozo, i) => (
            <Fragment key={i}>
              {trozo}
              {i < espacios.length && (
                <CampoEspacio
                  valor={valores[i] ?? ""}
                  alCambiar={(valor) => cambiar(i, valor)}
                  estado={estadoDe(i)}
                  esperada={estadoDe(i) === "incorrecto" ? espacios[i]?.aceptadas[0] : undefined}
                  etiqueta={`Espacio ${i + 1} de ${espacios.length}`}
                  deshabilitado={quieta}
                  autoFocus={i === 0 && !enRecuadro}
                />
              )}
            </Fragment>
          ))}
        </form>
      </Superficie>
      <BarraPregunta
        estado={estado}
        enVivo={enVivo}
        acierto={acerto}
        alFallar={{ detalle: textoConRespuestas(actividad) }}
        lista={completo}
        alComprobar={comprobar}
        alContinuar={(bien) => alTerminar(bien ? "acierto" : "fallo")}
      />
    </div>
  );
}
