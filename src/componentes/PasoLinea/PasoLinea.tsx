import { CircleAlert, Presentation, X } from "lucide-react";
import { datosTipo } from "../../editor/paleta.ts";
import { EN_VIVO_ACTIVIDAD } from "../../tipos/contrato.ts";
import {
  resumenActividad,
  TIEMPOS_PREGUNTA,
  textoTiempo,
  type PasoEnArmado,
  type TiempoPaso,
} from "../../utilidades/vivo.ts";
import BotonesOrden from "../BotonesOrden/BotonesOrden.tsx";
import Boton from "../Boton/Boton.tsx";
import CampoSelector from "../CampoSelector/CampoSelector.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./PasoLinea.module.css";

type PropsPasoLinea = {
  numero: number;
  paso: PasoEnArmado;
  // el de toda la sala, para la opción "El de la sala"
  tiempoSala: number | null;
  // en el juego no hay "Sin límite"
  conSinLimite: boolean;
  alCambiarTiempo: (tiempo: TiempoPaso) => void;
  alQuitar: () => void;
  alSubir: () => void;
  alBajar: () => void;
  esPrimero: boolean;
  esUltimo: boolean;
  error?: string;
  deshabilitado?: boolean;
};

function aValor(tiempo: TiempoPaso): string {
  return tiempo === "sala" ? "sala" : tiempo === null ? "sin" : String(tiempo);
}

function deValor(valor: string | null): TiempoPaso {
  if (valor === null || valor === "sala") return "sala";
  if (valor === "sin") return null;
  return Number(valor);
}

// Un paso de la línea de tiempo al armar una sala (docs/diseno.md, sección 4, "Aula en vivo del
// docente"), como BloqueActividad: su número, qué es y, en las preguntas, su tiempo.
export default function PasoLinea({
  numero,
  paso,
  tiempoSala,
  conSinLimite,
  alCambiarTiempo,
  alQuitar,
  alSubir,
  alBajar,
  esPrimero,
  esUltimo,
  error,
  deshabilitado = false,
}: PropsPasoLinea) {
  const tipo = paso.tipo === "actividad" ? datosTipo(paso.actividad.tipo) : null;
  const Icono = tipo?.icono ?? Presentation;
  const titulo = paso.tipo === "actividad" ? tipo?.etiqueta : `Diapositiva ${paso.pagina}`;
  const pregunta =
    paso.tipo === "actividad" && EN_VIVO_ACTIVIDAD[paso.actividad.tipo] === "pregunta";
  const idError = `paso-${paso.id}-error`;
  const sala =
    tiempoSala === null
      ? "El de la sala (sin límite)"
      : `El de la sala (${textoTiempo(tiempoSala)})`;

  return (
    <Superficie
      className={`${estilos.paso} ${error ? estilos.conError : ""}`}
      aria-describedby={error ? idError : undefined}
    >
      <div className={estilos.fila}>
        <span className={estilos.numero} aria-hidden="true">
          {numero}
        </span>
        <span className={estilos.circulo} aria-hidden="true">
          <Icono className={estilos.icono} />
        </span>
        <div className={estilos.textos}>
          <p className={estilos.titulo}>
            <span className="oculto">Paso {numero}: </span>
            {titulo}
          </p>
          {paso.tipo === "actividad" && (
            <>
              <p className={estilos.resumen}>{resumenActividad(paso.actividad, 70)}</p>
              <p className={estilos.leccion}>{paso.tituloLeccion}</p>
            </>
          )}
        </div>
        <div className={estilos.acciones}>
          <BotonesOrden
            alSubir={alSubir}
            alBajar={alBajar}
            esPrimero={esPrimero}
            esUltimo={esUltimo}
            etiqueta={`paso ${numero}`}
            deshabilitado={deshabilitado}
          />
          <Boton
            variante="fantasma"
            tamano="chico"
            icono={X}
            etiqueta={`Quitar el paso ${numero}`}
            deshabilitado={deshabilitado}
            alPulsar={alQuitar}
          >
            Quitar
          </Boton>
        </div>
      </div>
      {pregunta && paso.tipo === "actividad" && (
        <div className={estilos.tiempo}>
          <CampoSelector
            id={`tiempo-${paso.id}`}
            etiqueta={`Tiempo del paso ${numero}`}
            valor={aValor(paso.tiempo)}
            opciones={[
              { valor: "sala", texto: sala },
              ...(conSinLimite ? [{ valor: "sin", texto: "Sin límite" }] : []),
              ...TIEMPOS_PREGUNTA.map((segundos) => ({
                valor: String(segundos),
                texto: textoTiempo(segundos),
              })),
            ]}
            alCambiar={(valor) => alCambiarTiempo(deValor(valor))}
            deshabilitado={deshabilitado}
          />
        </div>
      )}
      {error && (
        <p id={idError} className={estilos.error}>
          <CircleAlert className={estilos.iconoError} aria-hidden="true" />
          {error}
        </p>
      )}
    </Superficie>
  );
}
