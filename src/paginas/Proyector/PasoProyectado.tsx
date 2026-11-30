import BloqueCodigo from "../../componentes/BloqueCodigo/BloqueCodigo.tsx";
import ImagenCurso from "../../componentes/ImagenCurso/ImagenCurso.tsx";
import OpcionRespuesta from "../../componentes/OpcionRespuesta/OpcionRespuesta.tsx";
import TarjetaVolteable from "../../componentes/TarjetaVolteable/TarjetaVolteable.tsx";
import VisorDiapositiva from "../../componentes/VisorDiapositiva/VisorDiapositiva.tsx";
import type { VistaDocente } from "../../tipos/contrato.ts";
import { partirTeoria } from "../../utilidades/actividades.ts";
import { consignaDe, numeroPregunta } from "../../utilidades/vivo.ts";
import estilos from "./PasoProyectado.module.css";

type PropsPasoProyectado = {
  vista: VistaDocente;
  tamano: "panel" | "proyector";
  // revelada o con "Mostrar respuestas": las opciones dejan su lugar a la distribución
  sinOpciones?: boolean;
};

function sinAccion() {}

// El paso actual como lo ve el proyector (docs/diseno.md, sección 5, "Proyector"): la
// diapositiva, la teoría, la tarjeta o la consigna de la pregunta (y, en opción múltiple, sus
// opciones numeradas, sin interacción). Nunca muestra la respuesta: eso lo decide la fase.
export default function PasoProyectado({
  vista,
  tamano,
  sinOpciones = false,
}: PropsPasoProyectado) {
  const { actual, pasos, sala } = vista;
  if (!actual) return null;
  const paso = pasos[actual.indice];
  if (!paso) return null;
  const clases = `${estilos.paso} ${estilos[tamano]}`;

  if (paso.tipo === "diapositiva") {
    return sala.idPresentacion && sala.paginasPresentacion ? (
      <div className={`${clases} ${estilos.diapositiva}`}>
        <VisorDiapositiva
          idPresentacion={sala.idPresentacion}
          pagina={paso.pagina}
          paginas={sala.paginasPresentacion}
          tamano={tamano === "proyector" ? "proyector" : "normal"}
        />
      </div>
    ) : null;
  }

  const { actividad } = paso;
  if (actividad.tipo === "teoria") {
    return (
      <article className={clases}>
        {actividad.titulo && <h2 className={estilos.consigna}>{actividad.titulo}</h2>}
        {partirTeoria(actividad.texto).map((bloque, i) => {
          if ("parrafo" in bloque) {
            return (
              <p key={i} className={estilos.texto}>
                {bloque.parrafo}
              </p>
            );
          }
          const imagen = actividad.imagenes?.[bloque.imagen];
          return imagen ? (
            <ImagenCurso key={i} imagen={imagen} etiqueta={imagen.textoAlternativo} />
          ) : null;
        })}
        {actividad.codigo && (
          <div className={estilos.codigo}>
            <BloqueCodigo codigo={actividad.codigo} />
          </div>
        )}
        {actividad.puntosClave && (
          <ul className={estilos.puntos}>
            {actividad.puntosClave.map((punto, i) => (
              <li key={i} className={estilos.texto}>
                {punto}
              </li>
            ))}
          </ul>
        )}
      </article>
    );
  }

  if (actividad.tipo === "tarjeta") {
    return (
      <div className={`${clases} ${estilos.tarjeta}`}>
        <TarjetaVolteable
          frente={actividad.frente}
          reverso={actividad.reverso}
          volteada={actual.volteada}
          alVoltear={sinAccion}
        />
      </div>
    );
  }

  const numero = numeroPregunta(pasos, actual.indice);
  return (
    <div className={clases}>
      <p className={estilos.numero}>
        Pregunta {numero} de {sala.totalPreguntas}
      </p>
      <h2 className={estilos.consigna}>{consignaDe(actividad)}</h2>
      {actividad.tipo === "opcionMultiple" && (
        <>
          {actividad.imagen && (
            <div className={estilos.imagen}>
              <ImagenCurso imagen={actividad.imagen} etiqueta={actividad.imagen.textoAlternativo} />
            </div>
          )}
          {actividad.codigo && (
            <div className={estilos.codigo}>
              <BloqueCodigo codigo={actividad.codigo} />
            </div>
          )}
          {!sinOpciones && (
            <div className={estilos.opciones}>
              {actividad.opciones.map((opcion, i) => (
                <OpcionRespuesta
                  key={i}
                  estado="normal"
                  numero={i + 1}
                  deshabilitada
                  alElegir={sinAccion}
                  {...("imagen" in opcion
                    ? { imagen: opcion.imagen }
                    : "simbolo" in opcion
                      ? { simbolo: opcion.simbolo }
                      : { texto: opcion.texto })}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
