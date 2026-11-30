import { useState } from "react";
import ElementoRespuesta from "../../componentes/ElementoRespuesta/ElementoRespuesta.tsx";
import LugarElemento from "../../componentes/LugarElemento/LugarElemento.tsx";
import ZonaElementos from "../../componentes/ZonaElementos/ZonaElementos.tsx";
import { useArrastrarElemento } from "../../hooks/useArrastrarElemento.ts";
import { useEnfocarAlMontar } from "../../hooks/useEnfocarAlMontar.ts";
import { useFocoElementos } from "../../hooks/useFocoElementos.ts";
import {
  colocarEnPrimerLibre,
  detalleOrdenar,
  lugaresVacios,
  mezclarSinResolver,
  primerLibre,
  quitarDeLugar,
  SIN_COLOCAR,
  soltarEnLugares,
  type Lugares,
} from "../../utilidades/relacionar.ts";
import { nombreDeContenido } from "../../utilidades/actividades.ts";
import { esImagen } from "../../utilidades/imagenes.ts";
import BarraPregunta from "../BarraPregunta.tsx";
import comun from "../comun.module.css";
import { useEstadoPregunta } from "../enVivo.ts";
import type { PropsActividad } from "../tipos.ts";
import estilos from "./Ordenar.module.css";

// Ordenar (spec F11): se llenan los lugares numerados, pulsando cada elemento o arrastrándolo a
// un lugar en concreto. Se acierta solo si todos quedan en su lugar. Desde F17, también en vivo.
export default function Ordenar({
  actividad,
  alInteractuar,
  alTerminar,
  enVivo,
}: PropsActividad<"ordenar">) {
  const { elementos } = actividad;
  const [orden] = useState(() => mezclarSinResolver(elementos.length));
  const [lugares, setLugares] = useState<Lugares>(
    () => enVivo?.respuestaInicial?.orden ?? lugaresVacios(elementos.length),
  );
  const pregunta = useEstadoPregunta(enVivo);
  const { quieta, resultadoVisible } = pregunta;
  const [anuncio, setAnuncio] = useState("");
  const inicio = useEnfocarAlMontar<HTMLHeadingElement>();
  const { raiz, pedirFoco, enfocarComprobar } = useFocoElementos();
  const completa = primerLibre(lugares) === -1;
  const acerto = lugares.every((elemento, lugar) => elemento === lugar);

  const arrastre = useArrastrarElemento<number, number | typeof SIN_COLOCAR>({
    alSoltar: (item, destino) => cambiar(soltarEnLugares(lugares, item, destino), item),
  });

  // F13: los elementos son todos textos o todos imágenes; "Imagen {n}" por su lugar al empezar
  const conImagenes = elementos.some(esImagen);

  function textoDe(elemento: number): string {
    return nombreDeContenido(elementos[elemento] ?? "", orden.indexOf(elemento) + 1);
  }

  function cambiar(nuevos: Lugares, elemento: number) {
    if (quieta) return;
    const lugar = nuevos.indexOf(elemento);
    const texto = textoDe(elemento);
    setLugares(nuevos);
    setAnuncio(lugar === -1 ? `${texto} sin colocar` : `${texto} en el lugar ${lugar + 1}`);
    alInteractuar();
  }

  function pulsar(elemento: number) {
    const colocado = lugares.includes(elemento);
    const nuevos = colocado
      ? quitarDeLugar(lugares, elemento)
      : colocarEnPrimerLibre(lugares, elemento);
    cambiar(nuevos, elemento);
    if (colocado) pedirFoco(`[data-elemento="${elemento}"]`);
    else if (primerLibre(nuevos) === -1) pedirFoco(null);
    else pedirFoco("[data-sin-colocar]");
  }

  function dibujar(elemento: number, lugar: number | null) {
    const contenido = elementos[elemento] ?? "";
    const texto = textoDe(elemento);
    const correcto = elemento === lugar;
    const partes = [
      texto,
      lugar !== null && `lugar ${lugar + 1}`,
      resultadoVisible && (correcto ? "correcto" : "incorrecto"),
    ];
    return (
      <ElementoRespuesta
        key={elemento}
        {...(esImagen(contenido)
          ? { imagen: contenido, forma: "mosaico" as const }
          : { texto: contenido })}
        estado={resultadoVisible ? (correcto ? "correcta" : "incorrecta") : "normal"}
        atenuada={arrastre.item === elemento}
        deshabilitada={quieta}
        etiqueta={partes.filter(Boolean).join(", ")}
        alPulsar={() => pulsar(elemento)}
        data-elemento={elemento}
        data-sin-colocar={lugar === null ? "" : undefined}
        {...(quieta ? {} : arrastre.propsOrigen(elemento))}
      />
    );
  }

  return (
    <div ref={raiz} className={comun.actividad} {...arrastre.propsRaiz}>
      <h2 ref={inicio} tabIndex={-1} className={comun.consigna}>
        {actividad.consigna}
      </h2>
      <div className={estilos.lugares}>
        {lugares.map((elemento, lugar) => (
          <LugarElemento
            key={lugar}
            numero={lugar + 1}
            mosaico={conImagenes}
            estado={resultadoVisible ? (elemento === lugar ? "correcto" : "incorrecto") : "normal"}
            resaltado={arrastre.destino === lugar}
            etiqueta={`Lugar ${lugar + 1}, vacío`}
            {...(quieta ? {} : arrastre.propsDestino(lugar))}
          >
            {elemento === null ? undefined : dibujar(elemento, lugar)}
          </LugarElemento>
        ))}
      </div>
      <ZonaElementos
        etiqueta="Elementos sin colocar"
        resaltada={arrastre.destino === SIN_COLOCAR}
        {...(quieta ? {} : arrastre.propsDestino(SIN_COLOCAR))}
      >
        {conImagenes ? (
          <div className={estilos.mosaicos}>
            {orden.filter((elemento) => !lugares.includes(elemento)).map((e) => dibujar(e, null))}
          </div>
        ) : (
          orden.filter((elemento) => !lugares.includes(elemento)).map((e) => dibujar(e, null))
        )}
      </ZonaElementos>
      <p className="oculto" aria-live="polite">
        {anuncio}
      </p>
      <BarraPregunta
        estado={pregunta}
        enVivo={enVivo}
        acierto={acerto}
        alFallar={detalleOrdenar(actividad)}
        lista={completa}
        enfocar={enfocarComprobar}
        alComprobar={() => {
          if (!completa) return;
          pregunta.comprobar({ tipo: "ordenar", orden: lugares.map((e) => e ?? 0) });
        }}
        alContinuar={(bien) => alTerminar(bien ? "acierto" : "fallo")}
      />
    </div>
  );
}
