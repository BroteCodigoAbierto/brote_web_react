import { CircleCheck, Users } from "lucide-react";
import type {
  Actividad,
  DistribucionRespuestas as TipoDistribucion,
  OpcionRespuesta,
} from "../../tipos/contrato.ts";
import { textoOpcion } from "../../utilidades/actividades.ts";
import { respuestaCorrecta } from "../../utilidades/vivo.ts";
import MiniaturaImagen from "../MiniaturaImagen/MiniaturaImagen.tsx";
import estilos from "./DistribucionRespuestas.module.css";

type PropsDistribucionRespuestas = {
  actividad: Actividad;
  distribucion: TipoDistribucion;
  revelada: boolean;
  tamano?: "panel" | "proyector";
};

type Barra = { clave: number; opcion: OpcionRespuesta | null; texto: string; correcta: boolean };

function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

// Cómo contestaron (docs/diseno.md, sección 4, "Aula en vivo del docente"; spec F17). En opción
// múltiple y grafo de commits, una barra por opción en el orden del autor; en los demás tipos,
// una sola barra de aciertos. Revelada, la correcta y la respuesta en texto.
export default function DistribucionRespuestas({
  actividad,
  distribucion,
  revelada,
  tamano = "panel",
}: PropsDistribucionRespuestas) {
  const { contestaron, conectados, aciertos, porOpcion } = distribucion;
  const barras: Barra[] | null =
    porOpcion === null
      ? null
      : actividad.tipo === "opcionMultiple"
        ? actividad.opciones.map((opcion, i) => ({
            clave: i,
            opcion,
            texto: textoOpcion(opcion),
            correcta: i === actividad.correcta,
          }))
        : actividad.tipo === "grafoCommits"
          ? actividad.commits.map((commit, i) => ({
              clave: i,
              opcion: null,
              texto: commit.nombre,
              correcta: i === actividad.respuesta,
            }))
          : null;
  const correcta = respuestaCorrecta(actividad);

  return (
    <div className={`${estilos.distribucion} ${estilos[tamano]}`}>
      <p className={estilos.conteo}>
        <Users aria-hidden="true" className={estilos.iconoConteo} />
        {contestaron} de {Math.max(conectados, contestaron)} contestaron
      </p>
      {barras ? (
        <ul className={estilos.barras}>
          {barras.map((barra) => {
            const cuantos = porOpcion?.[barra.clave] ?? 0;
            const p = porcentaje(cuantos, contestaron);
            const marca = revelada ? (barra.correcta ? estilos.correcta : estilos.tenue) : "";
            return (
              <li key={barra.clave} className={`${estilos.fila} ${marca}`}>
                <div className={estilos.encabezadoFila}>
                  {barra.opcion && "imagen" in barra.opcion ? (
                    <span className={estilos.opcionImagen}>
                      <MiniaturaImagen imagen={barra.opcion.imagen} />
                      <span>{barra.texto}</span>
                    </span>
                  ) : (
                    <span className={estilos.texto}>{barra.texto}</span>
                  )}
                  {revelada && barra.correcta && (
                    <span className={estilos.etiquetaCorrecta}>
                      <CircleCheck aria-hidden="true" /> Correcta
                    </span>
                  )}
                  <span className={estilos.cifra}>
                    {cuantos} · {p} %
                  </span>
                </div>
                <div className={estilos.pista} aria-hidden="true">
                  <div className={estilos.relleno} style={{ width: `${p}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={estilos.fila}>
          <div className={estilos.encabezadoFila}>
            <span className={estilos.texto}>{porcentaje(aciertos, contestaron)} % acertó</span>
          </div>
          <div className={estilos.pista} aria-hidden="true">
            <div
              className={`${estilos.relleno} ${estilos.rellenoAciertos}`}
              style={{ width: `${porcentaje(aciertos, contestaron)}%` }}
            />
          </div>
        </div>
      )}
      {revelada && !barras && (correcta.detalle || correcta.codigo || correcta.lineas) && (
        <div className={estilos.correctaTexto}>
          <p className={estilos.tituloCorrecta}>Respuesta correcta:</p>
          {correcta.codigo && <p className={estilos.codigo}>{correcta.codigo}</p>}
          {correcta.detalle && <p className={estilos.detalle}>{correcta.detalle}</p>}
          {correcta.lineas?.map((linea, i) => (
            <p key={i} className={`${estilos.detalle} ${estilos.linea}`}>
              {linea.map((parte, j) =>
                "texto" in parte ? (
                  <span key={j}>{parte.texto}</span>
                ) : (
                  <span key={j} className={estilos.opcionImagen}>
                    <MiniaturaImagen imagen={parte.imagen} />
                    {parte.imagen.textoAlternativo && <span>{parte.imagen.textoAlternativo}</span>}
                  </span>
                ),
              )}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
