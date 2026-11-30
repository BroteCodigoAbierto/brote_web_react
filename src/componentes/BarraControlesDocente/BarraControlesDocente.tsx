import {
  ChartBar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Lock,
  LockOpen,
  Pause,
  Play,
  Repeat,
  RotateCw,
  SkipForward,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import {
  LIMITES_VIVO,
  type OrdenDocente,
  type PasoSala,
  type VistaDocente,
} from "../../tipos/contrato.ts";
import { esRitmoPropio } from "../../utilidades/vivo.ts";
import Boton from "../Boton/Boton.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./BarraControlesDocente.module.css";

// "terminar" pide confirmación: lo resuelve el panel
type Control = { orden: OrdenDocente; texto: string; icono: LucideIcon };

type PropsBarraControlesDocente = {
  vista: VistaDocente;
  alOrden: (orden: OrdenDocente) => void;
  // la orden que se está mandando: su botón con indicador y los demás deshabilitados
  enviando: OrdenDocente["tipo"] | null;
  // reconectando
  deshabilitada?: boolean;
};

function control(orden: OrdenDocente, texto: string, icono: LucideIcon): Control {
  return { orden, texto, icono };
}

const TERMINAR = control({ tipo: "terminar" }, "Terminar sala", Flag);

// Los controles que valen en ese modo, estado y fase (spec F17, "Controles del docente"; las
// mismas reglas que aplicarOrden en el backend). El primero es el que sigue.
function controlesDe(vista: VistaDocente): { primario: Control | null; otros: Control[] } {
  const { sala, actual, pasos } = vista;
  const bloqueo = sala.entradaBloqueada
    ? control({ tipo: "bloquearEntrada", bloqueada: false }, "Abrir entrada", LockOpen)
    : control({ tipo: "bloquearEntrada", bloqueada: true }, "Bloquear entrada", Lock);

  if (sala.estado === "terminada") return { primario: null, otros: [] };
  if (sala.estado === "espera") {
    return { primario: control({ tipo: "empezar" }, "Empezar", Play), otros: [bloqueo] };
  }
  if (sala.estado === "pausada") {
    return { primario: control({ tipo: "reanudar" }, "Reanudar", Play), otros: [bloqueo] };
  }
  const pausar = control({ tipo: "pausar" }, "Pausar", Pause);
  if (esRitmoPropio(sala.modo) || actual === null) {
    return { primario: TERMINAR, otros: [pausar, bloqueo] };
  }

  const i = actual.indice;
  const paso = pasos[i];
  const ultimo = i + 1 >= pasos.length;
  const siguiente = ultimo ? TERMINAR : control({ tipo: "siguiente" }, "Siguiente", ChevronRight);
  const previo = pasos[i - 1];
  const anterior =
    i > 0 && !esPregunta(previo) ? control({ tipo: "anterior" }, "Anterior", ChevronLeft) : null;
  const pregunta = paso?.tipo === "actividad" && paso.uso === "pregunta" ? paso : null;
  const guiada = sala.modo === "claseGuiada";

  if (!pregunta) {
    const voltear =
      paso?.tipo === "actividad" && paso.actividad.tipo === "tarjeta"
        ? control({ tipo: "voltear" }, "Voltear", RotateCw)
        : null;
    return { primario: siguiente, otros: [anterior, voltear, pausar, bloqueo].filter(es) };
  }

  const saltar = control({ tipo: "saltar" }, "Saltar", SkipForward);
  const cerrar = control({ tipo: "cerrarRespuestas" }, "Cerrar respuestas", Lock);
  const revelar = control({ tipo: "revelar" }, "Revelar respuesta", Eye);
  const mostrar = actual.mostrarRespuestas
    ? null
    : control({ tipo: "mostrarRespuestas" }, "Mostrar respuestas", ChartBar);
  const repetir =
    guiada && !pregunta.saltado && pasos.length < LIMITES_VIVO.pasosMax
      ? control({ tipo: "repetir" }, "Repetir pregunta", Repeat)
      : null;

  switch (actual.fase) {
    case "abierta":
      return guiada
        ? { primario: revelar, otros: [cerrar, mostrar, saltar, pausar, bloqueo].filter(es) }
        : { primario: cerrar, otros: [saltar, pausar, bloqueo] };
    case "cerrada":
      return {
        primario: revelar,
        otros: [mostrar, repetir, siguiente, saltar, pausar, bloqueo].filter(es),
      };
    case "revelada":
      return guiada
        ? { primario: siguiente, otros: [repetir, pausar, bloqueo].filter(es) }
        : {
            primario: control({ tipo: "verPosiciones" }, "Ver posiciones", Trophy),
            otros: [siguiente, pausar, bloqueo],
          };
    default:
      return { primario: siguiente, otros: [pausar, bloqueo] };
  }
}

function esPregunta(paso: PasoSala | undefined): boolean {
  return paso?.tipo === "actividad" && paso.uso === "pregunta";
}

function es<T>(valor: T | null): valor is T {
  return valor !== null;
}

// Los controles de la fase actual, en una barra pegajosa abajo del panel (docs/diseno.md,
// sección 4, "Aula en vivo del docente"). Al cambiar de fase, el foco pasa al primario.
export default function BarraControlesDocente({
  vista,
  alOrden,
  enviando,
  deshabilitada = false,
}: PropsBarraControlesDocente) {
  const { primario, otros } = controlesDe(vista);
  const contenedorPrimario = useRef<HTMLDivElement>(null);
  const fase = `${vista.sala.estado}:${vista.actual?.indice ?? "-"}:${vista.actual?.fase ?? "-"}`;

  useEffect(() => {
    // solo si el foco ya estaba en la barra: no se lo quita a otra parte del panel
    const barra = contenedorPrimario.current?.closest("[data-barra-controles]");
    if (barra?.contains(document.activeElement) || document.activeElement === document.body) {
      contenedorPrimario.current?.querySelector("button")?.focus();
    }
  }, [fase]);

  if (!primario && otros.length === 0) return null;
  const ocupada = enviando !== null || deshabilitada;

  return (
    <Superficie tono="solido" elevada className={estilos.barra} data-barra-controles="">
      <div className={estilos.otros}>
        {otros.map(({ orden, texto, icono }) => (
          <Boton
            key={orden.tipo}
            variante="secundario"
            tamano="chico"
            icono={icono}
            enviando={enviando === orden.tipo}
            textoEnviando={texto}
            deshabilitado={ocupada}
            alPulsar={() => alOrden(orden)}
          >
            {texto}
          </Boton>
        ))}
      </div>
      {primario && (
        <div ref={contenedorPrimario} className={estilos.primario}>
          <Boton
            icono={primario.icono}
            enviando={enviando === primario.orden.tipo}
            textoEnviando={primario.texto}
            deshabilitado={ocupada}
            alPulsar={() => alOrden(primario.orden)}
          >
            {primario.texto}
          </Boton>
        </div>
      )}
    </Superficie>
  );
}
