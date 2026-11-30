import { ArrowLeft, CircleSlash, Flag, MonitorPlay, Pause } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Aviso from "../../componentes/Aviso/Aviso.tsx";
import BarraControlesDocente from "../../componentes/BarraControlesDocente/BarraControlesDocente.tsx";
import BarraProgreso from "../../componentes/BarraProgreso/BarraProgreso.tsx";
import Boton from "../../componentes/Boton/Boton.tsx";
import CodigoSala from "../../componentes/CodigoSala/CodigoSala.tsx";
import Dialogo from "../../componentes/Dialogo/Dialogo.tsx";
import DistribucionRespuestas from "../../componentes/DistribucionRespuestas/DistribucionRespuestas.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import Insignia from "../../componentes/Insignia/Insignia.tsx";
import ListaParticipantes from "../../componentes/ListaParticipantes/ListaParticipantes.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import TablaPosiciones from "../../componentes/TablaPosiciones/TablaPosiciones.tsx";
import Temporizador from "../../componentes/Temporizador/Temporizador.tsx";
import { ContextoImagenes } from "../../contextos/ContextoImagenes.ts";
import { useSalaEnVivo, type ConexionSala } from "../../hooks/useSalaEnVivo.ts";
import {
  accionSobreParticipante,
  leerErrorVivo,
  mandarOrden,
  urlImagenesSala,
} from "../../servicios/vivo.ts";
import {
  MENSAJES_VIVO,
  NOMBRE_MODO_SALA,
  type CuerpoAccionParticipante,
  type OrdenDocente,
  type ParticipanteEnSala,
  type VistaDocente,
  type VistaSala,
} from "../../tipos/contrato.ts";
import {
  codigoEnGrupos,
  enlaceSala,
  esRitmoPropio,
  ICONO_ESTADO_SALA,
  ICONO_MODO,
  NOMBRE_ESTADO_SALA,
  TONO_ESTADO_SALA,
} from "../../utilidades/vivo.ts";
import PasoProyectado from "../Proyector/PasoProyectado.tsx";
import estilos from "./PanelSala.module.css";

// El panel de la sala del docente (spec F17; docs/diseno.md, sección 5, "Panel de la sala"),
// fuera del marco, como el lienzo.
export default function PanelSala() {
  const { idSala = "" } = useParams();
  const { vista, desfase, conexion, error, fin, recargar } = useSalaEnVivo<VistaSala>(idSala);

  if (error || fin !== null || (vista && vista.vista !== "docente")) {
    const mensaje =
      vista && vista.vista !== "docente"
        ? MENSAJES_VIVO.soloDocente
        : fin
          ? fin
          : leerErrorVivo(error);
    return (
      <div className={estilos.estado}>
        <EstadoVacio
          icono={CircleSlash}
          titulo={mensaje || MENSAJES_VIVO.salaNoDisponible}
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
  if (vista.sala.estado === "terminada") {
    return (
      <div className={estilos.estado}>
        <EstadoVacio
          icono={Flag}
          titulo="Esta sala terminó."
          texto="Sus resultados quedaron guardados."
          accion={
            <div className={estilos.accionesEstado}>
              <Link to={`/estudio/vivo/${idSala}/resultados`}>Ver resultados</Link>
              <Link to="/estudio?pestana=vivo">Volver al Estudio</Link>
            </div>
          }
        />
      </div>
    );
  }
  return (
    <ContextoImagenes value={{ intento: 0, base: urlImagenesSala(idSala) }}>
      <Panel
        idSala={idSala}
        vista={vista}
        desfase={desfase}
        conexion={conexion}
        recargar={recargar}
      />
    </ContextoImagenes>
  );
}

type PropsPanel = {
  idSala: string;
  vista: VistaDocente;
  desfase: number;
  conexion: ConexionSala;
  recargar: () => void;
};

function Panel({ idSala, vista, desfase, conexion, recargar }: PropsPanel) {
  const navegar = useNavigate();
  const [enviando, setEnviando] = useState<OrdenDocente["tipo"] | null>(null);
  const [errorOrden, setErrorOrden] = useState<string | null>(null);
  const [confirmarTerminar, setConfirmarTerminar] = useState(false);
  const { sala, actual, pasos, participantes } = vista;
  const reconectando = conexion === "reconectando";
  const enlace = enlaceSala(sala.codigo);
  const paso = actual ? pasos[actual.indice] : undefined;
  const pregunta = paso?.tipo === "actividad" && paso.uso === "pregunta" ? paso : null;
  const activos = participantes.length;

  async function enviar(orden: OrdenDocente): Promise<boolean> {
    setEnviando(orden.tipo);
    setErrorOrden(null);
    try {
      await mandarOrden(idSala, { orden, version: vista.version });
      return true;
    } catch (err) {
      setErrorOrden(leerErrorVivo(err));
      recargar();
      return false;
    } finally {
      setEnviando(null);
    }
  }

  function alOrden(orden: OrdenDocente) {
    if (orden.tipo === "terminar") setConfirmarTerminar(true);
    else void enviar(orden);
  }

  async function terminar() {
    if (await enviar({ tipo: "terminar" })) {
      setConfirmarTerminar(false);
      void navegar(`/estudio/vivo/${idSala}/resultados`);
    } else {
      setConfirmarTerminar(false);
    }
  }

  async function alAccion(participante: ParticipanteEnSala, accion: CuerpoAccionParticipante) {
    setErrorOrden(null);
    try {
      await accionSobreParticipante(idSala, participante.idUsuario, accion);
    } catch (err) {
      setErrorOrden(leerErrorVivo(err));
    }
  }

  function abrirProyector() {
    window.open(`/estudio/vivo/${idSala}/proyector`, `proyector-${idSala}`);
  }

  const ritmoPropio = esRitmoPropio(sala.modo);
  const terminaron = participantes.filter((p) => p.entregado).length;
  const lista = (
    <ListaParticipantes
      participantes={participantes}
      modo={sala.modo}
      totalPasos={sala.totalPasos}
      conPregunta={pregunta !== null}
      alAccion={alAccion}
      deshabilitada={reconectando}
    />
  );
  const controles = (
    <BarraControlesDocente
      vista={vista}
      alOrden={alOrden}
      enviando={enviando}
      deshabilitada={reconectando}
    />
  );

  return (
    <div className={estilos.pantalla}>
      <Superficie tono="solido" elevada className={estilos.barra}>
        <Boton
          variante="enlace"
          tamano="chico"
          icono={ArrowLeft}
          alPulsar={() => navegar("/estudio?pestana=vivo")}
        >
          Estudio
        </Boton>
        <div className={estilos.encabezado}>
          <h1 className={estilos.titulo}>{sala.titulo}</h1>
          <div className={estilos.insignias}>
            <Insignia tono="primario" icono={ICONO_MODO[sala.modo]}>
              {NOMBRE_MODO_SALA[sala.modo]}
            </Insignia>
            <Insignia tono={TONO_ESTADO_SALA[sala.estado]} icono={ICONO_ESTADO_SALA[sala.estado]}>
              {NOMBRE_ESTADO_SALA[sala.estado]}
            </Insignia>
          </div>
        </div>
        <p className={estilos.codigo}>
          <span className="oculto">Código: </span>
          {codigoEnGrupos(sala.codigo)}
        </p>
        <div className={estilos.acciones}>
          <Boton variante="secundario" tamano="chico" icono={MonitorPlay} alPulsar={abrirProyector}>
            Abrir proyector
          </Boton>
          <Boton
            variante="peligro"
            tamano="chico"
            icono={Flag}
            deshabilitado={reconectando || enviando !== null}
            alPulsar={() => setConfirmarTerminar(true)}
          >
            Terminar sala
          </Boton>
        </div>
      </Superficie>

      {reconectando && <Aviso tono="info" texto="Reconectando…" />}
      {errorOrden && <Aviso tono="error" texto={errorOrden} />}

      {ritmoPropio && sala.estado !== "espera" ? (
        <div className={estilos.columna}>
          <Superficie className={estilos.tarjeta}>
            <div className={estilos.cabecera}>
              <h2 className={estilos.subtitulo}>Participantes</h2>
              <p className={estilos.nota}>
                {terminaron} de {activos} {sala.modo === "examen" ? "entregaron" : "terminaron"}
              </p>
            </div>
            <div className={estilos.progreso}>
              <BarraProgreso
                actual={terminaron}
                total={Math.max(activos, 1)}
                etiqueta="Participantes que terminaron"
                textoValor={`${terminaron} de ${activos}`}
              />
            </div>
            {sala.estado === "pausada" && <Aviso tono="info" icono={Pause} texto="En pausa" />}
            {lista}
          </Superficie>
          {controles}
        </div>
      ) : (
        <div className={estilos.zonas}>
          <div className={estilos.columna}>
            <Superficie className={estilos.tarjeta}>
              {sala.estado === "espera" ? (
                <>
                  <h2 className={estilos.subtitulo}>Entra con el código</h2>
                  <CodigoSala codigo={sala.codigo} enlace={enlace} tamano="panel" />
                  {sala.entradaBloqueada && (
                    <Aviso
                      tono="calido"
                      texto="La entrada está bloqueada: nadie nuevo puede entrar."
                    />
                  )}
                </>
              ) : (
                <>
                  {sala.estado === "pausada" && (
                    <Aviso tono="info" icono={Pause} texto="En pausa" />
                  )}
                  <PasoProyectado vista={vista} tamano="panel" />
                  {pregunta && actual && (
                    <div className={estilos.medidas}>
                      <Temporizador
                        terminaEn={actual.fase === "abierta" ? actual.terminaEn : null}
                        desfase={desfase}
                        total={pregunta.tiempo === null ? null : pregunta.tiempo * 1000}
                        pausadaEn={sala.pausadaEn}
                      />
                      {actual.fase === "posiciones" && vista.posiciones ? (
                        <TablaPosiciones posiciones={vista.posiciones} />
                      ) : (
                        vista.respuestasActual && (
                          <DistribucionRespuestas
                            actividad={pregunta.actividad}
                            distribucion={vista.respuestasActual}
                            revelada={actual.fase === "revelada"}
                          />
                        )
                      )}
                    </div>
                  )}
                </>
              )}
            </Superficie>
            {controles}
          </div>
          <Superficie className={`${estilos.tarjeta} ${estilos.lateral}`}>
            <div className={estilos.cabecera}>
              <h2 className={estilos.subtitulo}>Participantes</h2>
              <p className={estilos.nota}>{activos}</p>
            </div>
            {sala.modo === "juego" && vista.posiciones && actual?.fase !== "posiciones" && (
              <details className={estilos.posiciones}>
                <summary>Tabla de posiciones</summary>
                <TablaPosiciones posiciones={vista.posiciones} />
              </details>
            )}
            {lista}
          </Superficie>
        </div>
      )}

      <Dialogo
        abierto={confirmarTerminar}
        titulo="¿Terminar la sala?"
        texto="Todos pasarán a su pantalla final y el código dejará de servir."
        textoConfirmar="Terminar sala"
        textoCancelar="Seguir"
        enviando={enviando === "terminar"}
        alCancelar={() => setConfirmarTerminar(false)}
        alConfirmar={() => void terminar()}
      />
    </div>
  );
}
