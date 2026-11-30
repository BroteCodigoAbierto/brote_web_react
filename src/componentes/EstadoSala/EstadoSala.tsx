import {
  CircleCheck,
  Flag,
  Hourglass,
  Lock,
  Pause,
  RefreshCw,
  Send,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { MENSAJES_VIVO } from "../../tipos/contrato.ts";
import estilos from "./EstadoSala.module.css";

export type EstadoDeSala =
  | "espera"
  | "enviada"
  | "guardada"
  | "pausa"
  | "cerrada"
  | "reconectando"
  | "sinConexion"
  | "entregado";

const ESTADOS: Record<EstadoDeSala, { icono: LucideIcon; texto: string }> = {
  espera: { icono: Hourglass, texto: "Esperando a que empiece…" },
  enviada: { icono: Send, texto: "Respuesta enviada" },
  guardada: { icono: CircleCheck, texto: "Respuesta guardada" },
  pausa: { icono: Pause, texto: "En pausa" },
  cerrada: { icono: Lock, texto: MENSAJES_VIVO.tiempoAgotado },
  reconectando: { icono: RefreshCw, texto: "Reconectando…" },
  sinConexion: { icono: WifiOff, texto: "Sin conexión. Seguiremos cuando vuelva." },
  entregado: { icono: Flag, texto: "Tu examen se entregó" },
};

type PropsEstadoSala = { estado: EstadoDeSala };

// La banda de la vista del participante (docs/diseno.md, sección 4; spec F17): un aviso `info`
// (en sin conexión, `calido`) con su icono y su texto. "Respuesta guardada" va en textoSuave:
// no dice si acertó. Se anuncia al cambiar.
export default function EstadoSala({ estado }: PropsEstadoSala) {
  const { icono: Icono, texto } = ESTADOS[estado];
  const tono = estado === "sinConexion" ? estilos.calido : estilos.info;
  return (
    <p className={`${estilos.estado} ${tono} ${estilos[estado]}`} role="status">
      <Icono className={estilos.icono} aria-hidden="true" />
      <span>{texto}</span>
    </p>
  );
}
