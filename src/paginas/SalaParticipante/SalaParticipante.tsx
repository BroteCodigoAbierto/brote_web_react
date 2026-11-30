import { CircleCheck, CircleSlash, CircleX, X } from "lucide-react";
import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import ActividadEnVivo from "../../actividades/ActividadEnVivo/ActividadEnVivo.tsx";
import type { PropsEnVivo, RetroalimentacionEnVivo } from "../../actividades/tipos.ts";
import Aviso from "../../componentes/Aviso/Aviso.tsx";
import BarraProgreso from "../../componentes/BarraProgreso/BarraProgreso.tsx";
import BarraRespuesta from "../../componentes/BarraRespuesta/BarraRespuesta.tsx";
import Boton from "../../componentes/Boton/Boton.tsx";
import Dialogo from "../../componentes/Dialogo/Dialogo.tsx";
import EstadoSala, { type EstadoDeSala } from "../../componentes/EstadoSala/EstadoSala.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import PosicionPropia from "../../componentes/PosicionPropia/PosicionPropia.tsx";
import ResultadoLeccion from "../../componentes/ResultadoLeccion/ResultadoLeccion.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import Temporizador from "../../componentes/Temporizador/Temporizador.tsx";
import VisorDiapositiva from "../../componentes/VisorDiapositiva/VisorDiapositiva.tsx";
import { ContextoImagenes } from "../../contextos/ContextoImagenes.ts";
import { useSalaEnVivo, type ConexionSala } from "../../hooks/useSalaEnVivo.ts";
import { ErrorHttp } from "../../servicios/api.ts";
import {
  avanzarEnSala,
  esErrorDefinitivo,
  leerErrorVivo,
  mandarRespuesta,
  urlImagenesSala,
} from "../../servicios/vivo.ts";
import {
  MENSAJES_VIVO,
  NOMBRE_MODO_SALA,
  type RespuestaActividad,
  type VistaParticipante,
  type VistaSala,
} from "../../tipos/contrato.ts";
import { restanteMs } from "../../utilidades/reloj.ts";
import {
  bonoRacha,
  esRitmoPropio,
  leerActividad,
  resumenActividad,
  respuestaCorrecta,
} from "../../utilidades/vivo.ts";
import { reducirEnvios } from "./respuestas.ts";
import estilos from "./SalaParticipante.module.css";

function esperar(ms: number) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

// ¿Ya pasó `terminaEn`? Se vuelve a dibujar justo al vencer.
function useVencido(terminaEn: number | null, desfase: number, pausadaEn: number | null): boolean {
  const [ahora, setAhora] = useState(() => Date.now());
  const restante = terminaEn === null ? null : restanteMs(terminaEn, desfase, pausadaEn, ahora);
  useEffect(() => {
    if (restante === null || restante <= 0 || pausadaEn !== null) return;
    const espera = setTimeout(() => setAhora(Date.now()), restante + 50);
    return () => clearTimeout(espera);
  }, [restante, pausadaEn]);
  return restante !== null && restante <= 0;
}

// La vista del participante (spec F17; docs/diseno.md, sección 5, "Vista del participante"),
// fuera del marco, como la lección.
export default function SalaParticipante() {
  const { idSala = "" } = useParams();
  const { vista, desfase, conexion, error, fin } = useSalaEnVivo<VistaSala>(idSala);

  if (error || fin !== null) {
    return (
      <Estado>
        <EstadoVacio
          icono={CircleSlash}
          titulo={fin || leerErrorVivo(error) || MENSAJES_VIVO.salaNoDisponible}
          anunciar
          accion={<Link to="/vivo">Volver</Link>}
        />
      </Estado>
    );
  }
  if (!vista) {
    return (
      <Estado>
        <IndicadorCarga />
        <p className={estilos.entrando}>Entrando a la sala…</p>
      </Estado>
    );
  }
  if (vista.vista !== "participante") {
    return (
      <Estado>
        <EstadoVacio
          icono={CircleSlash}
          titulo={MENSAJES_VIVO.esDocente}
          anunciar
          accion={<Link to={`/estudio/vivo/${idSala}`}>Abrir el panel</Link>}
        />
      </Estado>
    );
  }
  return (
    <ContextoImagenes value={{ intento: 0, base: urlImagenesSala(idSala) }}>
      <Sala idSala={idSala} vista={vista} desfase={desfase} conexion={conexion} />
    </ContextoImagenes>
  );
}

function Estado({ children }: { children: ReactNode }) {
  return <div className={estilos.estado}>{children}</div>;
}

type PropsSala = {
  idSala: string;
  vista: VistaParticipante;
  desfase: number;
  conexion: ConexionSala;
};

function Sala({ idSala, vista, desfase, conexion }: PropsSala) {
  const navegar = useNavigate();
  const [envios, despachar] = useReducer(reducirEnvios, {});
  const enVuelo = useRef(new Map<number, Promise<void>>());
  const montada = useRef(true);
  const [paginaPropia, setPaginaPropia] = useState<number | null>(null);
  const [confirmarSalir, setConfirmarSalir] = useState(false);
  const [errorAvanzar, setErrorAvanzar] = useState<string | null>(null);
  const [avanzando, setAvanzando] = useState(false);
  // en el examen, enviar pasa a la siguiente: "Respuesta guardada" queda unos segundos encima
  const [guardadaHace, setGuardadaHace] = useState(false);
  // quien vuelve a entrar a un examen que ya entregó
  const [yaEntregado] = useState(() => vista.sala.modo === "examen" && vista.yo.entregado);
  const { sala, paso, yo, final, clave } = vista;
  const ritmoPropio = esRitmoPropio(sala.modo);
  const examen = sala.modo === "examen";
  const pausada = sala.estado === "pausada";

  useEffect(() => {
    montada.current = true;
    return () => {
      montada.current = false;
    };
  }, []);

  // la pregunta ocupa la pantalla: al volver a las diapositivas, sigue al presentador
  if (paso?.tipo !== "diapositiva" && paginaPropia !== null) setPaginaPropia(null);

  const terminaPregunta = paso?.tipo === "actividad" ? paso.terminaEn : null;
  const vencida = useVencido(terminaPregunta, desfase, sala.pausadaEn);

  function responder(indicePaso: number, respuesta: RespuestaActividad) {
    despachar({ tipo: "enviar", indicePaso, respuesta });
    const envio = enviarHastaConfirmar(indicePaso, respuesta);
    enVuelo.current.set(indicePaso, envio);
  }

  // se reintenta sin red o con un 5xx; un 4xx es la última palabra (tarde, otra respuesta...)
  async function enviarHastaConfirmar(indicePaso: number, respuesta: RespuestaActividad) {
    let espera = 1000;
    while (montada.current) {
      try {
        const { resultado } = await mandarRespuesta(idSala, { indicePaso, respuesta });
        despachar({ tipo: "confirmar", indicePaso, resultado });
        if (examen) {
          setGuardadaHace(true);
          setTimeout(() => {
            if (montada.current) setGuardadaHace(false);
          }, 2500);
        }
        return;
      } catch (err) {
        if (err instanceof ErrorHttp && err.estado === 429) {
          await esperar(1000);
        } else if (esErrorDefinitivo(err)) {
          despachar({ tipo: "rechazar", indicePaso, mensaje: leerErrorVivo(err) });
          return;
        } else {
          await esperar(espera);
          espera = Math.min(espera * 2, 8000);
        }
      }
    }
  }

  // a ritmo propio y en el examen: "Continuar" pasa al siguiente paso, cuando la respuesta ya
  // llegó al servidor
  async function avanzar(indicePaso: number) {
    setAvanzando(true);
    setErrorAvanzar(null);
    await enVuelo.current.get(indicePaso);
    try {
      await avanzarEnSala(idSala, { indicePaso });
    } catch (err) {
      setErrorAvanzar(leerErrorVivo(err));
    } finally {
      setAvanzando(false);
    }
  }

  function salir() {
    if (examen && !yo.entregado && sala.estado !== "terminada") setConfirmarSalir(true);
    else void navegar("/vivo");
  }

  // --- qué se ve -------------------------------------------------------------------------------

  const envio = paso?.tipo === "actividad" ? envios[paso.indice] : undefined;
  const contestada =
    paso?.tipo === "actividad" &&
    (paso.miRespuesta !== null || (envio !== undefined && envio.estado !== "rechazada"));
  const tarde = envio?.estado === "rechazada" && envio.mensaje === MENSAJES_VIVO.tiempoAgotado;
  const pregunta = paso?.tipo === "actividad" && paso.uso === "pregunta";
  const abierta = pregunta && paso.fase === "abierta" && !vencida;

  let banda: EstadoDeSala | null = null;
  if (conexion === "reconectando") banda = "reconectando";
  else if (sala.estado === "espera") banda = "espera";
  else if (pausada) banda = "pausa";
  else if (examen && guardadaHace && !final) banda = "guardada";
  else if (pregunta && !contestada && (!abierta || tarde) && paso.fase !== "revelada")
    banda = "cerrada";

  const progreso = paso
    ? {
        actual: paso.posicion - 1,
        total: sala.totalPasos,
        texto:
          paso.tipo === "actividad" && paso.numeroPregunta !== null
            ? `Pregunta ${paso.numeroPregunta} de ${sala.totalPreguntas}`
            : `Paso ${paso.posicion} de ${sala.totalPasos}`,
      }
    : null;

  return (
    <div className={estilos.sala}>
      <header className={estilos.encabezado}>
        <button
          type="button"
          className={estilos.salir}
          aria-label="Salir de la sala"
          onClick={salir}
        >
          <X aria-hidden="true" />
        </button>
        <div className={estilos.cabecera}>
          <p className={estilos.tituloSala}>{sala.titulo}</p>
          {progreso && (
            <div className={estilos.progreso}>
              <BarraProgreso
                actual={progreso.actual}
                total={progreso.total}
                etiqueta="Progreso de la sala"
                textoValor={progreso.texto}
              />
            </div>
          )}
        </div>
        {examen && yo.terminaEn !== null && !yo.entregado && sala.estado !== "terminada" && (
          <Temporizador
            terminaEn={yo.terminaEn}
            desfase={desfase}
            total={
              sala.configuracion.tiempoTotal === null
                ? null
                : sala.configuracion.tiempoTotal * 60_000
            }
            pausadaEn={sala.pausadaEn}
            examen
          />
        )}
      </header>

      <main className={estilos.contenido}>
        {banda && <EstadoSala estado={banda} />}
        {yaEntregado && <Aviso tono="info" texto={MENSAJES_VIVO.examenEntregado} />}
        {errorAvanzar && <Aviso tono="error" texto={errorAvanzar} />}

        {final ? (
          <PantallaFinal vista={vista} alVolver={() => void navegar("/vivo")} />
        ) : sala.estado === "espera" || !paso ? (
          <Superficie className={estilos.espera}>
            <h1 className={estilos.tituloEspera}>{sala.titulo}</h1>
            <p className={estilos.nota}>
              {sala.nombreDocente} · {NOMBRE_MODO_SALA[sala.modo]}
            </p>
          </Superficie>
        ) : paso.tipo === "diapositiva" ? (
          sala.idPresentacion && sala.paginasPresentacion ? (
            <>
              <VisorDiapositiva
                idPresentacion={sala.idPresentacion}
                pagina={paginaPropia ?? paso.pagina}
                paginas={sala.paginasPresentacion}
                paginaMaxima={ritmoPropio ? null : vista.paginaMaxima}
                siguiendo={paginaPropia === null}
                paginaPresentador={paso.pagina}
                alCambiarPagina={(pagina) =>
                  setPaginaPropia(pagina === paso.pagina ? null : pagina)
                }
                alSeguir={() => setPaginaPropia(null)}
              />
              {ritmoPropio && (
                <BarraRespuesta
                  estado="neutro"
                  textoBoton="Continuar"
                  deshabilitado={avanzando || pausada}
                  alPulsar={() => void avanzar(paso.indice)}
                />
              )}
            </>
          ) : null
        ) : (
          <>
            {pregunta && paso.terminaEn !== null && paso.fase === "abierta" && (
              <div className={estilos.reloj}>
                <Temporizador
                  terminaEn={paso.terminaEn}
                  desfase={desfase}
                  total={paso.abiertoEn === null ? null : paso.terminaEn - paso.abiertoEn}
                  pausadaEn={sala.pausadaEn}
                />
              </div>
            )}
            {sala.modo === "juego" && paso.fase === "posiciones" && (
              <PosicionPropia
                lugar={yo.lugar}
                puntos={yo.puntos ?? 0}
                racha={yo.racha ?? 0}
                ultimos={
                  paso.miRespuesta?.resultado.puntos != null
                    ? {
                        ganados: paso.miRespuesta.resultado.puntos,
                        racha: paso.miRespuesta.resultado.acierto ? bonoRacha(yo.racha ?? 0) : 0,
                      }
                    : { ganados: 0, racha: 0 }
                }
              />
            )}
            <ActividadEnVivo
              // un rechazo vuelve a empezar la actividad sin esa respuesta
              key={`${paso.indice}:${envio?.rechazos ?? 0}`}
              paso={paso}
              clave={clave}
              enVivo={{
                ...propsEnVivo(
                  vista,
                  envio?.estado === "rechazada" ? null : (envio?.respuesta ?? null),
                  pausada || !abierta,
                ),
                alResponder: (respuesta) => responder(paso.indice, respuesta),
              }}
              alContinuar={() => void avanzar(paso.indice)}
            />
          </>
        )}
      </main>

      <Dialogo
        abierto={confirmarSalir}
        titulo="¿Salir del examen?"
        texto="El tiempo sigue corriendo."
        textoConfirmar="Salir"
        textoCancelar="Seguir aquí"
        alCancelar={() => setConfirmarSalir(false)}
        alConfirmar={() => void navegar("/vivo")}
      />
    </div>
  );
}

// Cómo se porta la actividad en este modo y fase (docs/diseno.md, sección 4).
function propsEnVivo(
  vista: VistaParticipante,
  respuestaLocal: RespuestaActividad | null,
  bloqueada: boolean,
): Omit<PropsEnVivo, "alResponder"> {
  const { sala, paso, yo } = vista;
  const actividad = paso?.tipo === "actividad" ? paso : null;
  const pregunta = actividad?.uso === "pregunta";
  const retroalimentacion: RetroalimentacionEnVivo =
    sala.modo === "ritmoPropio"
      ? "inmediata"
      : sala.modo === "examen"
        ? pregunta
          ? "alTerminar"
          : "inmediata"
        : "alRevelar";
  const revelada = actividad?.fase === "revelada" || actividad?.fase === "posiciones";
  const resultado = actividad?.miRespuesta?.resultado ?? null;
  const puntos =
    sala.modo === "juego" && revelada && resultado?.puntos != null
      ? {
          ganados: resultado.puntos,
          racha: resultado.acierto ? bonoRacha(yo.racha ?? 0) : 0,
        }
      : null;
  return {
    retroalimentacion,
    revelada,
    bloqueada,
    respuestaInicial: actividad?.miRespuesta?.respuesta ?? respuestaLocal,
    volteada: actividad?.volteada ?? false,
    puntos,
  };
}

function PantallaFinal({ vista, alVolver }: { vista: VistaParticipante; alVolver: () => void }) {
  const { sala, final, yo, clave } = vista;
  if (!final) return null;
  const terminada = sala.estado === "terminada";
  const esperaAlDocente = !terminada && (
    <p className={estilos.nota}>Espera a que el docente termine la sala.</p>
  );

  if (sala.modo === "juego") {
    return (
      <div className={estilos.final}>
        <PosicionPropia
          lugar={final.lugar}
          total={final.totalParticipantes}
          puntos={final.puntos ?? 0}
          racha={yo.racha ?? 0}
          tamano="grande"
        />
        <BotonVolver alVolver={alVolver} />
      </div>
    );
  }

  if (sala.modo === "examen") {
    if (final.aciertos === null || !final.detalle) {
      return (
        <div className={estilos.final}>
          <EstadoSala estado="entregado" />
          {esperaAlDocente}
          {terminada && <BotonVolver alVolver={alVolver} />}
        </div>
      );
    }
    return (
      <div className={estilos.final}>
        <h1 className={estilos.tituloEspera}>Tu examen</h1>
        <p className={estilos.aciertos}>
          Acertaste {final.aciertos} de {final.preguntas}
        </p>
        <ol className={estilos.detalle}>
          {final.detalle.map((pregunta, i) => {
            const actividad = leerActividad(pregunta.actividadOfuscada, clave);
            const correcta = actividad ? respuestaCorrecta(actividad) : {};
            const Icono = pregunta.acierto ? CircleCheck : CircleX;
            return (
              <li
                key={i}
                className={`${estilos.filaDetalle} ${pregunta.acierto ? estilos.bien : estilos.mal}`}
              >
                <Icono className={estilos.iconoDetalle} aria-hidden="true" />
                <div className={estilos.textoDetalle}>
                  <p className={estilos.consignaDetalle}>
                    <span className="oculto">
                      {pregunta.acierto ? "Correcta: " : "Incorrecta: "}
                    </span>
                    {actividad ? resumenActividad(actividad) : `Pregunta ${i + 1}`}
                  </p>
                  {!pregunta.acierto && (correcta.codigo || correcta.detalle) && (
                    <p className={estilos.nota}>
                      Respuesta correcta: {correcta.codigo ?? correcta.detalle}
                    </p>
                  )}
                  {pregunta.respuesta === null && <p className={estilos.nota}>Sin contestar</p>}
                </div>
              </li>
            );
          })}
        </ol>
        <BotonVolver alVolver={alVolver} />
      </div>
    );
  }

  return (
    <div className={estilos.final}>
      <ResultadoLeccion
        titulo={sala.titulo}
        aciertos={final.aciertos ?? 0}
        preguntas={final.preguntas}
        alVolver={alVolver}
        textoVolver="Volver"
      />
      {esperaAlDocente}
    </div>
  );
}

function BotonVolver({ alVolver }: { alVolver: () => void }) {
  return <Boton alPulsar={alVolver}>Volver</Boton>;
}
