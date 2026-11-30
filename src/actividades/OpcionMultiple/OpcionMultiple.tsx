import { useId, useState } from "react";
import BloqueCodigo from "../../componentes/BloqueCodigo/BloqueCodigo.tsx";
import ImagenAmpliable from "../../componentes/ImagenAmpliable/ImagenAmpliable.tsx";
import OpcionRespuesta, {
  type EstadoOpcion,
} from "../../componentes/OpcionRespuesta/OpcionRespuesta.tsx";
import { useEnfocarAlMontar } from "../../hooks/useEnfocarAlMontar.ts";
import { useTeclasActividad } from "../../hooks/useTeclasActividad.ts";
import { mezclar, textoOpcion } from "../../utilidades/actividades.ts";
import BarraPregunta from "../BarraPregunta.tsx";
import comun from "../comun.module.css";
import { useEstadoPregunta } from "../enVivo.ts";
import type { PropsActividad } from "../tipos.ts";
import estilos from "./OpcionMultiple.module.css";

// Las teclas 1 a 9 no eligen nada mientras se escribe en un campo.
function escribiendo(objetivo: EventTarget | null): boolean {
  return objetivo instanceof Element && objetivo.closest("input, textarea") !== null;
}

// Opción múltiple (spec F03): una sola correcta, opciones mezcladas cada vez
// que aparece la pregunta (en el prototipo la correcta siempre era la primera). Desde F13,
// la pregunta puede llevar una imagen y las opciones pueden ser imágenes (mosaicos). Desde F17,
// también en vivo (`enVivo`).
export default function OpcionMultiple({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"opcionMultiple">) {
  const { pregunta, imagen, codigo, opciones, correcta } = actividad;
  // se mezclan una sola vez, al montar; cada una recuerda su lugar original
  const [mezcladas] = useState(() =>
    mezclar(opciones.map((opcion, indice) => ({ opcion, indice }))),
  );
  const [elegida, setElegida] = useState<number | null>(
    () => enVivo?.respuestaInicial?.elegida ?? null,
  );
  const estado = useEstadoPregunta(enVivo);
  const { quieta, resultadoVisible } = estado;
  const inicio = useEnfocarAlMontar<HTMLHeadingElement>();
  const idPregunta = useId();
  const conSimbolos = opciones.some((opcion) => "simbolo" in opcion);
  const conImagenes = opciones.some((opcion) => "imagen" in opcion);
  const acerto = elegida === correcta;

  function elegir(indice: number) {
    if (quieta) return;
    setElegida(indice);
    alInteractuar();
  }

  useTeclasActividad((evento) => {
    if (quieta || evento.ctrlKey || evento.metaKey || evento.altKey) return;
    if (escribiendo(evento.target)) return;
    const lugar = Number(evento.key);
    const opcion = mezcladas[lugar - 1];
    if (!Number.isInteger(lugar) || !opcion) return;
    evento.preventDefault();
    elegir(opcion.indice);
  });

  function estadoDe(indice: number): EstadoOpcion {
    if (!resultadoVisible) return indice === elegida ? "seleccionada" : "normal";
    if (indice === correcta) return "correcta";
    return indice === elegida ? "incorrecta" : "normal";
  }

  const respuestaCorrecta = opciones[correcta];

  return (
    <div className={comun.actividad}>
      <h2 ref={inicio} tabIndex={-1} id={idPregunta} className={comun.consigna}>
        {pregunta}
      </h2>
      {imagen && <ImagenAmpliable imagen={imagen} />}
      {codigo && <BloqueCodigo codigo={codigo} />}
      <div
        role="radiogroup"
        aria-labelledby={idPregunta}
        className={
          conImagenes ? estilos.mosaicosImagen : conSimbolos ? estilos.mosaicos : estilos.lista
        }
      >
        {mezcladas.map(({ opcion, indice }, lugar) => (
          <OpcionRespuesta
            key={indice}
            estado={estadoDe(indice)}
            {...("imagen" in opcion
              ? { imagen: opcion.imagen }
              : "simbolo" in opcion
                ? { simbolo: opcion.simbolo }
                : { texto: opcion.texto })}
            numero={lugar + 1}
            deshabilitada={quieta}
            alElegir={() => elegir(indice)}
          />
        ))}
      </div>
      <BarraPregunta
        estado={estado}
        enVivo={enVivo}
        acierto={acerto}
        alFallar={
          !respuestaCorrecta
            ? {}
            : "imagen" in respuestaCorrecta
              ? { lineas: [[{ imagen: respuestaCorrecta.imagen }]] }
              : { detalle: textoOpcion(respuestaCorrecta) }
        }
        lista={elegida !== null}
        alComprobar={() => {
          if (elegida !== null) estado.comprobar({ tipo: "opcionMultiple", elegida });
        }}
        alContinuar={(bien) => alTerminar(bien ? "acierto" : "fallo")}
      />
    </div>
  );
}
