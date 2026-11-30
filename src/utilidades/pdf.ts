import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { traerArchivoPresentacion } from "../servicios/vivo.ts";

// pdf.js (spec F17, presentaciones; brote_specs, research de F17, punto 4). Se carga con import()
// solo al ver o subir una presentación, y su worker lo resuelve Vite. Solo se dibuja la página en
// un canvas y se saca su texto para el lector de pantalla: sin capa de texto seleccionable, sin
// formularios ni enlaces, sin XFA. (La opción isEvalSupported del plan ya no existe en pdf.js 6:
// esa versión no evalúa código para las fuentes.)

type ModuloPdf = typeof import("pdfjs-dist");

let modulo: Promise<ModuloPdf> | null = null;

function pdfjs(): Promise<ModuloPdf> {
  modulo ??= Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]).then(([pdf, worker]) => {
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    return pdf;
  });
  // si no cargó (sin red), la próxima vez se vuelve a pedir
  modulo.catch(() => {
    modulo = null;
  });
  return modulo;
}

export async function abrirPdf(datos: Uint8Array): Promise<PDFDocumentProxy> {
  const { getDocument } = await pdfjs();
  return getDocument({ data: datos, enableXfa: false, stopAtErrors: false }).promise;
}

// Una presentación se abre una sola vez mientras dura la página.
const presentaciones = new Map<string, Promise<PDFDocumentProxy>>();

export function abrirPresentacion(idPresentacion: string): Promise<PDFDocumentProxy> {
  let documento = presentaciones.get(idPresentacion);
  if (!documento) {
    documento = traerArchivoPresentacion(idPresentacion).then(abrirPdf);
    presentaciones.set(idPresentacion, documento);
    // "Reintentar" la pide otra vez
    documento.catch(() => presentaciones.delete(idPresentacion));
  }
  return documento;
}

// La proporción de la página (ancho / alto).
export function proporcionDe(pagina: PDFPageProxy): number {
  const vista = pagina.getViewport({ scale: 1 });
  return vista.width / vista.height;
}

// Dibuja la página para que quepa en `ancho` × `alto` (px de CSS), con la densidad de la
// pantalla. Devuelve la tarea, para cancelarla si cambia la página antes de terminar.
export function dibujarPagina(
  pagina: PDFPageProxy,
  canvas: HTMLCanvasElement,
  ancho: number,
  alto: number = Number.POSITIVE_INFINITY,
): RenderTask {
  const base = pagina.getViewport({ scale: 1 });
  const escalaCss = Math.min(ancho / base.width, alto / base.height);
  const densidad = window.devicePixelRatio || 1;
  const vista = pagina.getViewport({ scale: escalaCss * densidad });
  canvas.width = Math.floor(vista.width);
  canvas.height = Math.floor(vista.height);
  canvas.style.width = `${Math.floor(base.width * escalaCss)}px`;
  canvas.style.height = `${Math.floor(base.height * escalaCss)}px`;
  return pagina.render({ canvas, viewport: vista });
}

// El texto de la página, para el lector de pantalla.
export async function textoDePagina(pagina: PDFPageProxy): Promise<string> {
  const contenido = await pagina.getTextContent();
  return contenido.items
    .map((item) => ("str" in item ? item.str : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// Suelta el documento y su worker (al cerrar el diálogo o elegir otro archivo).
export function cerrarPdf(documento: PDFDocumentProxy | null) {
  if (documento) void documento.loadingTask.destroy();
}
