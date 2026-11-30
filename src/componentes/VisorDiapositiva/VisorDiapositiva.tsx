import { ChevronLeft, ChevronRight, ImageOff, RotateCw } from "lucide-react";
import type { PDFPageProxy } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MENSAJES_VIVO } from "../../tipos/contrato.ts";
import {
  abrirPresentacion,
  dibujarPagina,
  proporcionDe,
  textoDePagina,
} from "../../utilidades/pdf.ts";
import Aviso from "../Aviso/Aviso.tsx";
import Boton from "../Boton/Boton.tsx";
import estilos from "./VisorDiapositiva.module.css";

type PropsVisorDiapositiva = {
  idPresentacion: string;
  // la que se ve
  pagina: number;
  paginas: number;
  // hasta dónde se puede navegar; null: sin flechas (el proyector, el ritmo propio)
  paginaMaxima?: number | null;
  // sigue al presentador; si no, el aviso con "Seguir al presentador"
  siguiendo?: boolean;
  paginaPresentador?: number | null;
  alCambiarPagina?: (pagina: number) => void;
  alSeguir?: () => void;
  tamano?: "normal" | "proyector";
};

type Fase = "cargando" | "lista" | "fallo";

// Una página del PDF de la sala (docs/diseno.md, sección 4; spec F17, "Diapositivas
// sincronizadas"): un canvas con pdf.js, con su proporción. Su nombre accesible es "Diapositiva
// {n} de {total}" seguido del texto de la página. Con el foco en el visor, las flechas del
// teclado pasan de diapositiva.
export default function VisorDiapositiva({
  idPresentacion,
  pagina,
  paginas,
  paginaMaxima = null,
  siguiendo = true,
  paginaPresentador = null,
  alCambiarPagina,
  alSeguir,
  tamano = "normal",
}: PropsVisorDiapositiva) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [caja, setCaja] = useState({ ancho: 0, alto: 0 });
  const [intento, setIntento] = useState(0);
  // lo que pasó con la última página pedida; otra página (o "Reintentar") está cargando
  const clave = `${idPresentacion}:${pagina}:${intento}`;
  const [resultado, setResultado] = useState<{
    clave: string;
    fase: Exclude<Fase, "cargando">;
    texto: string;
    proporcion: number;
  } | null>(null);
  const fase: Fase = resultado?.clave === clave ? resultado.fase : "cargando";
  const texto = resultado?.clave === clave ? resultado.texto : "";
  const proporcion = resultado?.proporcion ?? 16 / 9;

  // el espacio disponible: el ancho y, en el proyector, también el alto
  const medir = useCallback((elemento: HTMLDivElement | null) => {
    if (!elemento) return;
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada) setCaja({ ancho: entrada.contentRect.width, alto: entrada.contentRect.height });
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    const destino = canvas.current;
    if (!destino || caja.ancho === 0) return;
    let vigente = true;
    let tarea: ReturnType<typeof dibujarPagina> | null = null;
    let paginaPdf: PDFPageProxy | null = null;
    const pedida = `${idPresentacion}:${pagina}:${intento}`;
    abrirPresentacion(idPresentacion)
      .then((documento) => documento.getPage(pagina))
      .then(async (cargada) => {
        if (!vigente) return;
        paginaPdf = cargada;
        const medida = proporcionDe(cargada);
        const alto = tamano === "proyector" ? caja.alto : caja.ancho / medida;
        tarea = dibujarPagina(cargada, destino, caja.ancho, alto);
        const [textoPagina] = await Promise.all([textoDePagina(cargada), tarea.promise]);
        if (vigente) {
          setResultado({ clave: pedida, fase: "lista", texto: textoPagina, proporcion: medida });
        }
      })
      .catch((error: unknown) => {
        // cambiar de página cancela el dibujo anterior: eso no es un fallo
        if (vigente && !(error instanceof Error && error.name === "RenderingCancelledException")) {
          setResultado((antes) => ({
            clave: pedida,
            fase: "fallo",
            texto: "",
            proporcion: antes?.proporcion ?? 16 / 9,
          }));
        }
      });
    return () => {
      vigente = false;
      tarea?.cancel();
      paginaPdf?.cleanup();
    };
  }, [idPresentacion, pagina, caja.ancho, caja.alto, tamano, intento]);

  const conFlechas = tamano === "normal" && paginaMaxima !== null && alCambiarPagina !== undefined;
  const limite = Math.min(paginaMaxima ?? paginas, paginas);

  function ir(destino: number) {
    if (!alCambiarPagina || destino < 1 || destino > limite || destino === pagina) return;
    alCambiarPagina(destino);
  }

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    if (!conFlechas) return;
    if (evento.key === "ArrowLeft") {
      evento.preventDefault();
      ir(pagina - 1);
    } else if (evento.key === "ArrowRight") {
      evento.preventDefault();
      ir(pagina + 1);
    }
  }

  const nombre = `Diapositiva ${pagina} de ${paginas}`;

  return (
    <div className={`${estilos.visor} ${estilos[tamano]}`}>
      {!siguiendo && paginaPresentador !== null && alSeguir && (
        <div className={estilos.aviso}>
          <Aviso tono="info" texto={`El presentador va en la diapositiva ${paginaPresentador}`} />
          <Boton variante="secundario" tamano="chico" alPulsar={alSeguir}>
            Seguir al presentador
          </Boton>
        </div>
      )}
      <div
        ref={medir}
        className={estilos.marco}
        style={tamano === "normal" ? { aspectRatio: String(proporcion) } : undefined}
        role="img"
        aria-label={texto ? `${nombre}. ${texto}` : nombre}
        tabIndex={conFlechas ? 0 : undefined}
        onKeyDown={alTeclear}
      >
        <canvas
          ref={canvas}
          className={`${estilos.canvas} ${fase === "lista" ? "" : estilos.oculto}`}
          aria-hidden="true"
        />
        {fase === "cargando" && (
          <span className={estilos.cargando} aria-hidden="true">
            <span className={estilos.anillo} />
          </span>
        )}
        {fase === "fallo" && (
          <div className={estilos.fallo}>
            <ImageOff className={estilos.iconoFallo} aria-hidden="true" />
            <p>{MENSAJES_VIVO.diapositivaNoCarga}</p>
            <Boton
              variante="secundario"
              tamano="chico"
              icono={RotateCw}
              alPulsar={() => setIntento((n) => n + 1)}
            >
              Reintentar
            </Boton>
          </div>
        )}
      </div>
      {conFlechas && (
        <div className={estilos.navegacion}>
          <button
            type="button"
            className={estilos.flecha}
            aria-label="Diapositiva anterior"
            disabled={pagina <= 1}
            onClick={() => ir(pagina - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span className={estilos.numero}>
            {pagina} / {paginas}
          </span>
          <button
            type="button"
            className={estilos.flecha}
            aria-label="Diapositiva siguiente"
            disabled={pagina >= limite}
            onClick={() => ir(pagina + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
