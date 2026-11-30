import { CircleSlash, Maximize, Pause, Users } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useParams } from "react-router";
import Aviso from "../../componentes/Aviso/Aviso.tsx";
import BarraProgreso from "../../componentes/BarraProgreso/BarraProgreso.tsx";
import Boton from "../../componentes/Boton/Boton.tsx";
import CodigoSala from "../../componentes/CodigoSala/CodigoSala.tsx";
import DistribucionRespuestas from "../../componentes/DistribucionRespuestas/DistribucionRespuestas.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import Marca from "../../componentes/Marca/Marca.tsx";
import Podio from "../../componentes/Podio/Podio.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import TablaPosiciones from "../../componentes/TablaPosiciones/TablaPosiciones.tsx";
import Temporizador from "../../componentes/Temporizador/Temporizador.tsx";
import { ContextoImagenes } from "../../contextos/ContextoImagenes.ts";
import { useEspacio } from "../../hooks/useEspacio.ts";
import { useSalaEnVivo } from "../../hooks/useSalaEnVivo.ts";
import { leerErrorVivo, urlImagenesSala } from "../../servicios/vivo.ts";
import { MENSAJES_VIVO, type VistaDocente, type VistaSala } from "../../tipos/contrato.ts";
import {
  codigoEnGrupos,
  enlaceSala,
  enlaceSinProtocolo,
  esRitmoPropio,
  numeroPregunta,
} from "../../utilidades/vivo.ts";
import PasoProyectado from "./PasoProyectado.tsx";
import estilos from "./Proyector.module.css";

function suscribirPantallaCompleta(avisar: () => void) {
  document.addEventListener("fullscreenchange", avisar);
  return () => document.removeEventListener("fullscreenchange", avisar);
}

function usePantallaCompleta(): boolean {
  return useSyncExternalStore(suscribirPantallaCompleta, () => document.fullscreenElement !== null);
}

// Lo que se anuncia al cambiar de fase (spec F17, "Accesibilidad").
function anuncioDe(vista: VistaDocente): string {
  const { sala, actual, pasos } = vista;
  if (sala.estado === "pausada") return "En pausa";
  if (sala.estado === "espera") return "Esperando a que empiece";
  if (sala.estado === "terminada") return "La sala terminó";
  if (!actual) return "En curso";
  const paso = pasos[actual.indice];
  if (paso?.tipo === "diapositiva") return `Diapositiva ${paso.pagina}`;
  if (paso?.tipo === "actividad" && paso.uso === "pregunta") {
    const numero = numeroPregunta(pasos, actual.indice);
    const fase =
      actual.fase === "revelada"
        ? "respuesta revelada"
        : actual.fase === "posiciones"
          ? "tabla de posiciones"
          : actual.fase === "cerrada"
            ? "cerrada"
            : "abierta";
    return `Pregunta ${numero} de ${sala.totalPreguntas}, ${fase}`;
  }
  return `Paso ${actual.indice + 1} de ${sala.totalPasos}`;
}

// La vista del proyector (spec F17; docs/diseno.md, sección 5, "Proyector"): la ventana del
// docente, con su sesión y su propio stream. Fuera del marco, a pantalla completa, con superficies
// opacas y los tokens proyector*. Nunca muestra la respuesta antes de revelar.
export default function Proyector() {
  const { idSala = "" } = useParams();
  const { vista, desfase, conexion, error, fin } = useSalaEnVivo<VistaSala>(idSala, "proyector");

  if (error || fin !== null || (vista && vista.vista !== "docente")) {
    const mensaje =
      vista && vista.vista !== "docente" ? MENSAJES_VIVO.soloDocente : fin || leerErrorVivo(error);
    return (
      <div className={estilos.estado}>
        <EstadoVacio
          icono={CircleSlash}
          titulo={mensaje}
          anunciar
          accion={<Link to="/estudio?pestana=vivo">Volver al Estudio</Link>}
        />
      </div>
    );
  }
  if (!vista) {
    return (
      <div className={estilos.estado}>
        <IndicadorCarga />
      </div>
    );
  }
  return (
    <ContextoImagenes value={{ intento: 0, base: urlImagenesSala(idSala) }}>
      <Pantalla vista={vista} desfase={desfase} reconectando={conexion === "reconectando"} />
    </ContextoImagenes>
  );
}

type PropsPantalla = { vista: VistaDocente; desfase: number; reconectando: boolean };

function Pantalla({ vista, desfase, reconectando }: PropsPantalla) {
  const { configuracion } = useEspacio();
  const completa = usePantallaCompleta();
  const { sala } = vista;
  const enlace = enlaceSala(sala.codigo);
  const [anuncio, setAnuncio] = useState("");
  const texto = anuncioDe(vista);

  // se anuncia cada cambio de fase (un efecto: el texto cambia con la foto)
  useEffect(() => {
    const espera = setTimeout(() => setAnuncio(texto), 100);
    return () => clearTimeout(espera);
  }, [texto]);

  function pantallaCompleta() {
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  return (
    <div className={estilos.proyector}>
      <header className={estilos.encabezado}>
        <div className={estilos.marca}>
          <Marca nombre={configuracion.nombreInstancia} />
          <p className={estilos.tituloSala}>{sala.titulo}</p>
        </div>
        <div className={estilos.entrada}>
          {sala.estado !== "espera" && sala.estado !== "terminada" && (
            <p className={estilos.enlace}>
              {enlaceSinProtocolo(enlace)} · <strong>{codigoEnGrupos(sala.codigo)}</strong>
            </p>
          )}
          {!completa && (
            <Boton variante="fantasma" tamano="chico" icono={Maximize} alPulsar={pantallaCompleta}>
              Pantalla completa
            </Boton>
          )}
        </div>
      </header>
      {reconectando && (
        <div className={estilos.aviso}>
          <Aviso tono="info" texto="Reconectando…" />
        </div>
      )}
      <main className={estilos.centro}>
        <Contenido vista={vista} desfase={desfase} enlace={enlace} />
      </main>
      {sala.estado === "pausada" && (
        <div className={estilos.pausa}>
          <Superficie tono="solido" elevada className={estilos.cartelPausa}>
            <Pause className={estilos.iconoPausa} aria-hidden="true" />
            <p>En pausa</p>
          </Superficie>
        </div>
      )}
      <p className="oculto" aria-live="polite">
        {anuncio}
      </p>
    </div>
  );
}

function Contenido({
  vista,
  desfase,
  enlace,
}: {
  vista: VistaDocente;
  desfase: number;
  enlace: string;
}) {
  const { sala, actual, pasos, participantes } = vista;

  if (sala.estado === "espera") {
    return (
      <div className={estilos.espera}>
        <p className={estilos.lema}>Entra con el código</p>
        <CodigoSala codigo={sala.codigo} enlace={enlace} tamano="proyector" />
        <p className={estilos.cuantos}>
          <Users aria-hidden="true" className={estilos.iconoCuantos} />
          {participantes.length === 1 ? "1 participante" : `${participantes.length} participantes`}
        </p>
        <ul className={estilos.nombres}>
          {[...participantes]
            .sort((a, b) => a.numero - b.numero)
            .map((p) => (
              <li key={p.idUsuario} className={estilos.nombre}>
                {p.nombreOculto ? `Participante ${p.numero}` : p.nombre}
              </li>
            ))}
        </ul>
      </div>
    );
  }

  if (sala.estado === "terminada") {
    return sala.modo === "juego" && vista.posiciones && vista.posiciones.length > 0 ? (
      <Podio posiciones={vista.posiciones} />
    ) : (
      <p className={estilos.gracias}>¡Gracias por participar!</p>
    );
  }

  if (esRitmoPropio(sala.modo) || !actual) {
    const terminaron = participantes.filter((p) => p.entregado).length;
    return (
      <div className={estilos.espera}>
        <CodigoSala codigo={sala.codigo} enlace={enlace} tamano="proyector" />
        <p className={estilos.lema}>
          {terminaron} de {participantes.length}{" "}
          {sala.modo === "examen" ? "entregaron" : "terminaron"}
        </p>
        <div className={estilos.progreso}>
          <BarraProgreso
            actual={terminaron}
            total={Math.max(participantes.length, 1)}
            etiqueta="Participantes que terminaron"
            textoValor={`${terminaron} de ${participantes.length}`}
          />
        </div>
      </div>
    );
  }

  const paso = pasos[actual.indice];
  const pregunta = paso?.tipo === "actividad" && paso.uso === "pregunta" ? paso : null;
  if (!pregunta) {
    return <PasoProyectado vista={vista} tamano="proyector" />;
  }

  const distribucion = vista.respuestasActual;
  if (actual.fase === "posiciones") {
    return (
      <div className={estilos.posiciones}>
        <p className={estilos.lema}>Posiciones</p>
        <TablaPosiciones posiciones={vista.posiciones ?? []} maximo={5} tamano="proyector" />
      </div>
    );
  }
  const revelada = actual.fase === "revelada";
  const conDistribucion = (revelada || actual.mostrarRespuestas) && distribucion !== null;

  return (
    <div className={estilos.pregunta}>
      <div className={estilos.consigna}>
        <PasoProyectado vista={vista} tamano="proyector" sinOpciones={conDistribucion} />
        {conDistribucion && (
          <DistribucionRespuestas
            actividad={pregunta.actividad}
            distribucion={distribucion}
            revelada={revelada}
            tamano="proyector"
          />
        )}
      </div>
      {!conDistribucion && (
        <aside className={estilos.lado}>
          <Temporizador
            terminaEn={actual.fase === "abierta" ? actual.terminaEn : null}
            desfase={desfase}
            total={pregunta.tiempo === null ? null : pregunta.tiempo * 1000}
            pausadaEn={sala.pausadaEn}
            tamano="proyector"
          />
          {distribucion && (
            <p className={estilos.contestaron}>
              {distribucion.contestaron} de{" "}
              {Math.max(distribucion.conectados, distribucion.contestaron)} contestaron
            </p>
          )}
        </aside>
      )}
    </div>
  );
}
