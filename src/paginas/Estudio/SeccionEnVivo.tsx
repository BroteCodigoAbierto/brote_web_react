import { FileUp, Plus, Presentation, Radio } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useState } from "react";
import { useNavigate } from "react-router";
import Boton from "../../componentes/Boton/Boton.tsx";
import CampoPdf, { type EstadoCampoPdf } from "../../componentes/CampoPdf/CampoPdf.tsx";
import CampoTexto from "../../componentes/CampoTexto/CampoTexto.tsx";
import Dialogo from "../../componentes/Dialogo/Dialogo.tsx";
import ErrorCarga from "../../componentes/ErrorCarga/ErrorCarga.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import TarjetaPresentacion from "../../componentes/TarjetaPresentacion/TarjetaPresentacion.tsx";
import TarjetaSala from "../../componentes/TarjetaSala/TarjetaSala.tsx";
import { usePeticion } from "../../hooks/usePeticion.ts";
import {
  borrarPresentacion,
  esMensaje,
  leerErrorVivo,
  subirPresentacion,
  traerPresentaciones,
  traerSalas,
} from "../../servicios/vivo.ts";
import { LIMITES_VIVO, MENSAJES_VIVO } from "../../tipos/contrato.ts";
import { abrirPdf, cerrarPdf } from "../../utilidades/pdf.ts";
import estilos from "./Estudio.module.css";

// "En vivo" del Estudio (spec F17, "Preparar una presentación" y "Crear una sala"; docs/diseno.md,
// sección 5, "En vivo del Estudio"): las salas del docente y sus presentaciones, cada sección
// con sus propios estados.
export default function SeccionEnVivo() {
  return (
    <div className={estilos.bloque}>
      <SeccionSalas />
      <SeccionPresentaciones />
    </div>
  );
}

function SeccionSalas() {
  const navegar = useNavigate();
  const { datos, cargando, error, recargar } = usePeticion(traerSalas);
  const nueva = () => void navegar("/estudio/vivo/nueva");

  return (
    <section className={estilos.bloque} aria-labelledby="titulo-salas">
      <div className={estilos.cabeceraBloque}>
        <h2 id="titulo-salas" className={estilos.tituloSeccion}>
          Salas
        </h2>
        <div className={estilos.accionesBloque}>
          <Boton tamano="chico" icono={Plus} alPulsar={nueva}>
            Nueva sala
          </Boton>
        </div>
      </div>
      {cargando ? (
        <IndicadorCarga />
      ) : error || !datos ? (
        <ErrorCarga mensaje={leerErrorVivo(error)} alReintentar={recargar} />
      ) : datos.salas.length === 0 ? (
        <EstadoVacio
          icono={Radio}
          titulo="Todavía no tienes salas"
          texto="Arma una clase guiada, un juego, una práctica a ritmo propio o un examen con las actividades de tus cursos."
          accion={
            <Boton icono={Plus} alPulsar={nueva}>
              Nueva sala
            </Boton>
          }
        />
      ) : (
        <ul className={estilos.cuadricula}>
          {datos.salas.map((sala) => (
            <li key={sala.id}>
              <TarjetaSala sala={sala} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// El nombre del archivo sin ".pdf", como título propuesto.
function tituloDeArchivo(nombre: string): string {
  return Array.from(nombre.replace(/\.pdf$/i, "").trim())
    .slice(0, LIMITES_VIVO.tituloMax)
    .join("");
}

function SeccionPresentaciones() {
  const { datos, cargando, error, recargar } = usePeticion(traerPresentaciones);
  const [abierto, setAbierto] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [documento, setDocumento] = useState<PDFDocumentProxy | null>(null);
  const [estadoPdf, setEstadoPdf] = useState<EstadoCampoPdf>("vacio");
  const [errorPdf, setErrorPdf] = useState<string | undefined>();
  const [titulo, setTitulo] = useState("");
  const [errorTitulo, setErrorTitulo] = useState<string | undefined>();

  function abrir() {
    setAbierto(true);
    setArchivo(null);
    setDocumento(null);
    setEstadoPdf("vacio");
    setErrorPdf(undefined);
    setTitulo("");
    setErrorTitulo(undefined);
  }

  function cerrar() {
    cerrarPdf(documento);
    setDocumento(null);
    setAbierto(false);
  }

  async function elegir(elegido: File) {
    setErrorPdf(undefined);
    const esPdf = elegido.type === "application/pdf" || /\.pdf$/i.test(elegido.name);
    if (!esPdf) return setErrorPdf(MENSAJES_VIVO.noEsPdf);
    if (elegido.size > LIMITES_VIVO.presentacionPesoMax)
      return setErrorPdf(MENSAJES_VIVO.pdfPesado);
    const anterior = estadoPdf;
    setEstadoPdf("leyendo");
    let leido: PDFDocumentProxy;
    try {
      leido = await abrirPdf(new Uint8Array(await elegido.arrayBuffer()));
    } catch {
      setErrorPdf(MENSAJES_VIVO.pdfIlegible);
      setEstadoPdf(anterior === "listo" ? "listo" : "vacio");
      return;
    }
    if (leido.numPages < 1 || leido.numPages > LIMITES_VIVO.presentacionPaginasMax) {
      cerrarPdf(leido);
      setErrorPdf(
        leido.numPages < 1 ? MENSAJES_VIVO.pdfSinPaginas : MENSAJES_VIVO.pdfDemasiadasPaginas,
      );
      setEstadoPdf(anterior === "listo" ? "listo" : "vacio");
      return;
    }
    cerrarPdf(documento);
    setDocumento(leido);
    setArchivo(elegido);
    setEstadoPdf("listo");
    if (titulo.trim() === "") setTitulo(tituloDeArchivo(elegido.name));
  }

  async function guardar() {
    const limpio = titulo.trim();
    const largo = Array.from(limpio).length;
    const errorDelTitulo =
      largo === 0
        ? MENSAJES_VIVO.tituloVacio
        : largo > LIMITES_VIVO.tituloMax
          ? MENSAJES_VIVO.tituloLargo
          : undefined;
    setErrorTitulo(errorDelTitulo);
    if (!archivo || !documento) setErrorPdf(MENSAJES_VIVO.noEsPdf);
    if (errorDelTitulo || !archivo || !documento) return;
    setEstadoPdf("subiendo");
    try {
      await subirPresentacion(archivo, limpio, documento.numPages);
      cerrar();
      recargar();
    } catch (err) {
      const mensaje = leerErrorVivo(err);
      if (esMensaje(err, MENSAJES_VIVO.tituloVacio) || esMensaje(err, MENSAJES_VIVO.tituloLargo)) {
        setErrorTitulo(mensaje);
      } else {
        setErrorPdf(mensaje);
      }
      setEstadoPdf("listo");
    }
  }

  async function borrar(id: string): Promise<string | null> {
    try {
      await borrarPresentacion(id);
      recargar();
      return null;
    } catch (err) {
      return leerErrorVivo(err);
    }
  }

  const subirBoton = (
    <Boton variante="secundario" tamano="chico" icono={FileUp} alPulsar={abrir}>
      Subir presentación
    </Boton>
  );

  return (
    <section className={estilos.bloque} aria-labelledby="titulo-presentaciones">
      <div className={estilos.cabeceraBloque}>
        <h2 id="titulo-presentaciones" className={estilos.tituloSeccion}>
          Presentaciones
        </h2>
        <div className={estilos.accionesBloque}>{subirBoton}</div>
      </div>
      {cargando ? (
        <IndicadorCarga />
      ) : error || !datos ? (
        <ErrorCarga mensaje={leerErrorVivo(error)} alReintentar={recargar} />
      ) : datos.presentaciones.length === 0 ? (
        <EstadoVacio
          icono={Presentation}
          titulo="Todavía no subes presentaciones"
          texto="Sube un PDF para mostrar tus diapositivas en el proyector y en el dispositivo de cada participante."
          accion={subirBoton}
        />
      ) : (
        <ul className={estilos.cuadricula}>
          {datos.presentaciones.map((presentacion) => (
            <li key={presentacion.id}>
              <TarjetaPresentacion
                presentacion={presentacion}
                alBorrar={() => borrar(presentacion.id)}
              />
            </li>
          ))}
        </ul>
      )}
      <Dialogo
        abierto={abierto}
        titulo="Subir presentación"
        texto="Elige el PDF de tus diapositivas y ponle un título."
        textoConfirmar="Guardar"
        textoCancelar="Cancelar"
        varianteConfirmar="primario"
        enviando={estadoPdf === "subiendo"}
        alCancelar={cerrar}
        alConfirmar={() => void guardar()}
      >
        <div className={estilos.formulario}>
          <CampoPdf
            id="pdf-presentacion"
            documento={documento}
            peso={archivo?.size ?? 0}
            estado={estadoPdf}
            error={errorPdf}
            alElegir={(elegido) => void elegir(elegido)}
          />
          <CampoTexto
            id="titulo-presentacion"
            etiqueta="Título"
            valor={titulo}
            alCambiar={setTitulo}
            error={errorTitulo}
            maxLongitud={LIMITES_VIVO.tituloMax}
            deshabilitado={estadoPdf === "subiendo"}
          />
        </div>
      </Dialogo>
    </section>
  );
}
