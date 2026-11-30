import { CircleAlert, FileUp } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, type ChangeEvent } from "react";
import { formatearPeso } from "../../utilidades/imagenes.ts";
import { dibujarPagina } from "../../utilidades/pdf.ts";
import Boton from "../Boton/Boton.tsx";
import estilos from "./CampoPdf.module.css";

export type EstadoCampoPdf = "vacio" | "leyendo" | "listo" | "subiendo";

type PropsCampoPdf = {
  id: string;
  // el PDF ya leído: su primera página es la portada
  documento: PDFDocumentProxy | null;
  peso: number;
  alElegir: (archivo: File) => void;
  estado: EstadoCampoPdf;
  error?: string;
};

const ANCHO_PORTADA = 160;

// El PDF al subir una presentación (docs/diseno.md, sección 4, "Aula en vivo del docente"; spec
// F17, "Preparar una presentación"), como CampoImagen. Quien lo usa lee el archivo con pdf.js
// (sus páginas) y lo sube.
export default function CampoPdf({ id, documento, peso, alElegir, estado, error }: PropsCampoPdf) {
  const entrada = useRef<HTMLInputElement>(null);
  const portada = useRef<HTMLCanvasElement>(null);
  const idError = `${id}-error`;

  useEffect(() => {
    const canvas = portada.current;
    if (!documento || !canvas) return;
    let tarea: ReturnType<typeof dibujarPagina> | null = null;
    let vigente = true;
    void documento.getPage(1).then((pagina) => {
      if (!vigente) return;
      tarea = dibujarPagina(pagina, canvas, ANCHO_PORTADA);
      tarea.promise.catch(() => undefined);
    });
    return () => {
      vigente = false;
      tarea?.cancel();
    };
  }, [documento]);

  function alCambiar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = "";
    if (archivo) alElegir(archivo);
  }

  const ocupado = estado === "leyendo" || estado === "subiendo";

  return (
    <div className={estilos.campo}>
      <input
        ref={entrada}
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        className="oculto"
        aria-describedby={error ? idError : undefined}
        onChange={alCambiar}
        disabled={ocupado}
      />
      {estado === "vacio" && (
        <div className={estilos.vacio}>
          <Boton
            variante="secundario"
            tamano="chico"
            icono={FileUp}
            alPulsar={() => entrada.current?.click()}
          >
            Elegir PDF
          </Boton>
          <p className={estilos.nota}>PDF de hasta 25 MB y 200 páginas.</p>
        </div>
      )}
      {estado === "leyendo" && (
        <p className={estilos.leyendo} role="status">
          <span className={estilos.anillo} aria-hidden="true" />
          Leyendo el PDF…
        </p>
      )}
      {(estado === "listo" || estado === "subiendo") && documento && (
        <div className={estilos.listo}>
          <canvas
            ref={portada}
            className={estilos.portada}
            role="img"
            aria-label="Primera página del PDF"
          />
          <div className={estilos.datos}>
            <p className={estilos.nota}>
              {documento.numPages === 1 ? "1 página" : `${documento.numPages} páginas`} ·{" "}
              {formatearPeso(peso)}
            </p>
            {estado === "subiendo" ? (
              <p className={estilos.leyendo} role="status">
                <span className={estilos.anillo} aria-hidden="true" />
                Subiendo…
              </p>
            ) : (
              <Boton
                variante="secundario"
                tamano="chico"
                icono={FileUp}
                alPulsar={() => entrada.current?.click()}
              >
                Cambiar
              </Boton>
            )}
          </div>
        </div>
      )}
      {error && (
        <p id={idError} className={estilos.error} role="alert">
          <CircleAlert className={estilos.iconoError} aria-hidden="true" />
          {error}
        </p>
      )}
      <p className={estilos.ayuda}>
        ¿Tu presentación está en PowerPoint, Keynote o Google Slides? Expórtala como PDF:
        PowerPoint, en Archivo › Exportar › PDF; Keynote, en Archivo › Exportar a › PDF; Google
        Slides, en Archivo › Descargar › Documento PDF.
      </p>
    </div>
  );
}
