import { Check, Clock, Ellipsis, Eye, EyeOff, Flag, UserX } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  TIEMPOS_EXTRA,
  type CuerpoAccionParticipante,
  type ModoSala,
  type ParticipanteEnSala,
} from "../../tipos/contrato.ts";
import { esRitmoPropio } from "../../utilidades/vivo.ts";
import Dialogo from "../Dialogo/Dialogo.tsx";
import Insignia from "../Insignia/Insignia.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./ListaParticipantes.module.css";

type PropsListaParticipantes = {
  participantes: ParticipanteEnSala[];
  modo: ModoSala;
  totalPasos: number;
  // a ritmo del docente: la pregunta actual está abierta o ya cerró (para "Contestó")
  conPregunta: boolean;
  alAccion: (participante: ParticipanteEnSala, accion: CuerpoAccionParticipante) => Promise<void>;
  deshabilitada?: boolean;
};

// Los participantes en el panel del docente (docs/diseno.md, sección 4, "Aula en vivo del
// docente"; spec F17, "Sala de espera"). El nombre real lo ve solo el docente.
export default function ListaParticipantes({
  participantes,
  modo,
  totalPasos,
  conPregunta,
  alAccion,
  deshabilitada = false,
}: PropsListaParticipantes) {
  const [menu, setMenu] = useState<string | null>(null);
  const [expulsar, setExpulsar] = useState<ParticipanteEnSala | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function hacer(participante: ParticipanteEnSala, accion: CuerpoAccionParticipante) {
    setEnviando(true);
    try {
      await alAccion(participante, accion);
      setMenu(null);
    } finally {
      setEnviando(false);
    }
  }

  if (participantes.length === 0) {
    return <p className={estilos.vacia}>Todavía no entra nadie.</p>;
  }

  return (
    <>
      <ul className={estilos.lista}>
        {[...participantes]
          .sort((a, b) => a.numero - b.numero)
          .map((participante) => (
            <li key={participante.idUsuario} className={estilos.fila}>
              <div className={estilos.datos}>
                <p className={estilos.nombre}>{participante.nombre}</p>
                <div className={estilos.estado}>
                  <span
                    className={`${estilos.punto} ${participante.conectado ? estilos.conectado : ""}`}
                    aria-hidden="true"
                  />
                  <span>{participante.conectado ? "Conectado" : "Desconectado"}</span>
                  <Avance
                    participante={participante}
                    modo={modo}
                    totalPasos={totalPasos}
                    conPregunta={conPregunta}
                  />
                </div>
                {participante.nombreOculto && (
                  <Insignia icono={EyeOff}>Oculto como Participante {participante.numero}</Insignia>
                )}
              </div>
              <MenuAcciones
                participante={participante}
                modo={modo}
                abierto={menu === participante.idUsuario}
                deshabilitado={deshabilitada || enviando}
                alAbrir={() =>
                  setMenu((antes) =>
                    antes === participante.idUsuario ? null : participante.idUsuario,
                  )
                }
                alCerrar={() => setMenu(null)}
                alAccion={(accion) => void hacer(participante, accion)}
                alExpulsar={() => {
                  setMenu(null);
                  setExpulsar(participante);
                }}
              />
            </li>
          ))}
      </ul>
      <Dialogo
        abierto={expulsar !== null}
        titulo={`¿Expulsar a ${expulsar?.nombre ?? ""}?`}
        texto="Saldrá de la sala y no podrá volver a entrar a ella."
        textoConfirmar="Expulsar"
        textoCancelar="Cancelar"
        enviando={enviando}
        alCancelar={() => setExpulsar(null)}
        alConfirmar={() => {
          if (!expulsar) return;
          void hacer(expulsar, { accion: "expulsar" }).finally(() => setExpulsar(null));
        }}
      />
    </>
  );
}

function Avance({
  participante,
  modo,
  totalPasos,
  conPregunta,
}: {
  participante: ParticipanteEnSala;
  modo: ModoSala;
  totalPasos: number;
  conPregunta: boolean;
}) {
  const partes: ReactNode[] = [];
  if (esRitmoPropio(modo)) {
    if (participante.entregado) {
      partes.push(
        <span key="entrego" className={estilos.marca}>
          <Flag aria-hidden="true" /> {modo === "examen" ? "Entregó" : "Terminó"}
        </span>,
      );
    } else if (participante.posicion !== null) {
      partes.push(
        <span key="paso">
          Paso {participante.posicion} de {totalPasos}
        </span>,
      );
    }
    if (modo === "ritmoPropio" || participante.entregado) {
      partes.push(
        <span key="aciertos">
          {participante.aciertos} de {participante.preguntas}
        </span>,
      );
    }
    if (participante.tiempoExtra > 0) {
      partes.push(
        <span key="extra" className={estilos.marca}>
          <Clock aria-hidden="true" /> +{participante.tiempoExtra} %
        </span>,
      );
    }
  } else {
    if (conPregunta && participante.respondioActual) {
      partes.push(
        <span key="contesto" className={`${estilos.marca} ${estilos.contesto}`}>
          <Check aria-hidden="true" /> Contestó
        </span>,
      );
    }
    if (modo === "juego" && participante.puntos !== null) {
      partes.push(<span key="puntos">{participante.puntos} puntos</span>);
    }
  }
  return <>{partes}</>;
}

type PropsMenuAcciones = {
  participante: ParticipanteEnSala;
  modo: ModoSala;
  abierto: boolean;
  deshabilitado: boolean;
  alAbrir: () => void;
  alCerrar: () => void;
  alAccion: (accion: CuerpoAccionParticipante) => void;
  alExpulsar: () => void;
};

function MenuAcciones({
  participante,
  modo,
  abierto,
  deshabilitado,
  alAbrir,
  alCerrar,
  alAccion,
  alExpulsar,
}: PropsMenuAcciones) {
  const contenedor = useRef<HTMLDivElement>(null);

  // Esc o un clic fuera lo cierran
  useEffect(() => {
    if (!abierto) return;
    function alTeclear(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        alCerrar();
        contenedor.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    }
    function alPulsarFuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) alCerrar();
    }
    document.addEventListener("keydown", alTeclear);
    document.addEventListener("pointerdown", alPulsarFuera);
    contenedor.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.removeEventListener("pointerdown", alPulsarFuera);
    };
  }, [abierto, alCerrar]);

  return (
    <div className={estilos.acciones} ref={contenedor}>
      <button
        type="button"
        className={estilos.botonMenu}
        aria-label={`Acciones para ${participante.nombre}`}
        aria-haspopup="menu"
        aria-expanded={abierto}
        disabled={deshabilitado}
        onClick={alAbrir}
      >
        <Ellipsis aria-hidden="true" />
      </button>
      {abierto && (
        <Superficie tono="solido" elevada className={estilos.menu} role="menu">
          <button
            type="button"
            role="menuitem"
            className={estilos.opcion}
            disabled={deshabilitado}
            onClick={() =>
              alAccion({ accion: participante.nombreOculto ? "mostrarNombre" : "ocultarNombre" })
            }
          >
            {participante.nombreOculto ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
            {participante.nombreOculto ? "Mostrar nombre" : "Ocultar nombre"}
          </button>
          {esRitmoPropio(modo) && (
            <div className={estilos.tiempoExtra} role="group" aria-label="Tiempo extra">
              <span className={estilos.etiquetaGrupo}>
                <Clock aria-hidden="true" /> Tiempo extra
              </span>
              <div className={estilos.porcentajes}>
                {TIEMPOS_EXTRA.map((porcentaje) => (
                  <button
                    key={porcentaje}
                    type="button"
                    role="menuitemradio"
                    aria-checked={participante.tiempoExtra === porcentaje}
                    className={`${estilos.porcentaje} ${participante.tiempoExtra === porcentaje ? estilos.elegido : ""}`}
                    disabled={deshabilitado}
                    onClick={() => alAccion({ accion: "tiempoExtra", porcentaje })}
                  >
                    {porcentaje === 0 ? "Ninguno" : `+${porcentaje} %`}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            role="menuitem"
            className={`${estilos.opcion} ${estilos.peligro}`}
            disabled={deshabilitado}
            onClick={alExpulsar}
          >
            <UserX aria-hidden="true" />
            Expulsar
          </button>
        </Superficie>
      )}
    </div>
  );
}
