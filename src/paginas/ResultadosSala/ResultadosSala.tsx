import { ArrowLeft, Calendar, Download, Users } from "lucide-react";
import { useCallback } from "react";
import { useNavigate, useParams } from "react-router";
import Boton from "../../componentes/Boton/Boton.tsx";
import ErrorCarga from "../../componentes/ErrorCarga/ErrorCarga.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import Insignia from "../../componentes/Insignia/Insignia.tsx";
import TablaResultados from "../../componentes/TablaResultados/TablaResultados.tsx";
import { datosTipo } from "../../editor/paleta.ts";
import { usePeticion } from "../../hooks/usePeticion.ts";
import { leerErrorVivo, traerResultadosSala } from "../../servicios/vivo.ts";
import { NOMBRE_MODO_SALA, type ResultadosSala as Resultados } from "../../tipos/contrato.ts";
import { descargarCsv } from "../../utilidades/csv.ts";
import { ICONO_MODO } from "../../utilidades/vivo.ts";
import estilos from "./ResultadosSala.module.css";

const FECHA = new Intl.DateTimeFormat("es", { dateStyle: "long", timeStyle: "short" });

function nombreArchivo(titulo: string, parte: string): string {
  const base = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "sala"}-${parte}.csv`;
}

function exportarParticipantes(datos: Resultados) {
  const { sala, porParticipante } = datos;
  const juego = sala.modo === "juego";
  const examen = sala.modo === "examen";
  descargarCsv(
    nombreArchivo(sala.titulo, "por-participante"),
    [
      "Nombre",
      "Correo",
      "Aciertos",
      "Preguntas",
      "Sin contestar",
      ...(juego ? ["Puntos"] : []),
      ...(examen ? ["Entregó"] : []),
    ],
    porParticipante.map((p) => [
      p.nombre,
      p.correo,
      p.aciertos,
      p.preguntas,
      p.sinContestar,
      ...(juego ? [p.puntos ?? 0] : []),
      ...(examen ? [p.entregado ? "Sí" : "No"] : []),
    ]),
  );
}

function exportarPreguntas(datos: Resultados) {
  const { sala, porPregunta } = datos;
  descargarCsv(
    nombreArchivo(sala.titulo, "por-pregunta"),
    [
      "Paso",
      "Tipo",
      "Pregunta",
      "Lección",
      "Contestaron",
      "Aciertos",
      "Aciertos (%)",
      "Por opción",
    ],
    porPregunta.map((p) => [
      p.indicePaso + 1,
      datosTipo(p.tipo).etiqueta,
      p.resumen,
      p.tituloLeccion,
      p.contestaron,
      p.aciertos,
      p.porcentajeAciertos,
      p.porOpcion ? p.porOpcion.map((n, i) => `Opción ${i + 1}: ${n}`).join("; ") : "",
    ]),
  );
}

// Los resultados de una sala (spec F17, "Terminar y resultados"; docs/diseno.md, sección 5,
// "Resultados de una sala"), en el marco.
export default function ResultadosSala() {
  const { idSala = "" } = useParams();
  const navegar = useNavigate();
  const { datos, cargando, error, recargar } = usePeticion(
    useCallback(() => traerResultadosSala(idSala), [idSala]),
  );

  const volver = (
    <div>
      <Boton
        variante="enlace"
        tamano="chico"
        icono={ArrowLeft}
        alPulsar={() => navegar("/estudio?pestana=vivo")}
      >
        Estudio
      </Boton>
    </div>
  );

  if (cargando) {
    return (
      <section className={estilos.pagina}>
        {volver}
        <IndicadorCarga />
      </section>
    );
  }
  if (error || !datos) {
    return (
      <section className={estilos.pagina}>
        {volver}
        <ErrorCarga mensaje={leerErrorVivo(error)} alReintentar={recargar} />
      </section>
    );
  }

  const { sala, porParticipante, porPregunta } = datos;
  const juego = sala.modo === "juego";
  const examen = sala.modo === "examen";

  return (
    <section className={estilos.pagina}>
      {volver}
      <header className={estilos.encabezado}>
        <h1 className={estilos.titulo}>{sala.titulo}</h1>
        <div className={estilos.insignias}>
          <Insignia tono="primario" icono={ICONO_MODO[sala.modo]}>
            {NOMBRE_MODO_SALA[sala.modo]}
          </Insignia>
          <Insignia icono={Calendar}>
            {FECHA.format(new Date(sala.terminadaEn ?? sala.creadaEn))}
          </Insignia>
        </div>
      </header>

      {porParticipante.length === 0 ? (
        <EstadoVacio icono={Users} titulo="Nadie participó en esta sala" />
      ) : (
        <>
          <section className={estilos.seccion} aria-labelledby="por-participante">
            <div className={estilos.cabecera}>
              <h2 id="por-participante" className={estilos.subtitulo}>
                Por participante
              </h2>
              <Boton
                variante="secundario"
                tamano="chico"
                icono={Download}
                alPulsar={() => exportarParticipantes(datos)}
              >
                Exportar CSV
              </Boton>
            </div>
            <TablaResultados
              titulo="Resultados por participante"
              columnas={[
                { titulo: "Nombre" },
                { titulo: "Aciertos", numerica: true },
                { titulo: "Sin contestar", numerica: true },
                ...(juego ? [{ titulo: "Puntos", numerica: true }] : []),
                ...(examen ? [{ titulo: "Entregó" }] : []),
              ]}
              filas={porParticipante.map((p) => ({
                clave: p.idUsuario,
                celdas: [
                  p.nombre,
                  `${p.aciertos} de ${p.preguntas}`,
                  p.sinContestar,
                  ...(juego ? [p.puntos ?? 0] : []),
                  ...(examen ? [p.entregado ? "Sí" : "No"] : []),
                ],
              }))}
            />
          </section>

          <section className={estilos.seccion} aria-labelledby="por-pregunta">
            <div className={estilos.cabecera}>
              <h2 id="por-pregunta" className={estilos.subtitulo}>
                Por pregunta
              </h2>
              <Boton
                variante="secundario"
                tamano="chico"
                icono={Download}
                alPulsar={() => exportarPreguntas(datos)}
              >
                Exportar CSV
              </Boton>
            </div>
            {porPregunta.length === 0 ? (
              <p className={estilos.nota}>Esta sala no tuvo preguntas.</p>
            ) : (
              <TablaResultados
                titulo="Resultados por pregunta, de la más fallada a la menos"
                columnas={[
                  { titulo: "Pregunta" },
                  { titulo: "Lección" },
                  { titulo: "Contestaron", numerica: true },
                  { titulo: "Aciertos", numerica: true },
                ]}
                filas={porPregunta.map((p) => ({
                  clave: String(p.indicePaso),
                  celdas: [
                    `${datosTipo(p.tipo).etiqueta}: ${p.resumen}`,
                    p.tituloLeccion,
                    p.contestaron,
                    { porcentaje: p.porcentajeAciertos },
                  ],
                }))}
              />
            )}
          </section>
        </>
      )}
    </section>
  );
}
