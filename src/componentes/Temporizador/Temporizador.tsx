import { AlarmClock, Pause, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { formatoReloj, restanteMs, textoRestante } from "../../utilidades/reloj.ts";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./Temporizador.module.css";

type PropsTemporizador = {
  // en ms desde la época, con la hora del servidor; sin él no se dibuja
  terminaEn: number | null;
  // hora del servidor − hora del dispositivo
  desfase: number;
  // el tiempo completo en ms, para la barra
  total: number | null;
  // en pausa, desde cuándo (hora del servidor): el reloj se queda quieto
  pausadaEn: number | null;
  // el tiempo total de un examen: se anuncia por minutos
  examen?: boolean;
  tamano?: "normal" | "proyector";
};

const ULTIMOS_MS = 10_000;
const AVISOS_PREGUNTA = [60, 30, 10, 5].map((s) => s * 1000);
const AVISOS_EXAMEN = [30, 10, 5, 1].map((m) => m * 60_000);

// El tiempo restante de una pregunta o de un examen (docs/diseno.md, sección 4; spec F17), con
// la hora del servidor. Se anuncia al aparecer y en los avisos (60, 30, 10 y 5 s; en un examen,
// 30, 10, 5 y 1 min), no cada segundo.
export default function Temporizador({
  terminaEn,
  desfase,
  total,
  pausadaEn,
  examen = false,
  tamano = "normal",
}: PropsTemporizador) {
  const [ahora, setAhora] = useState(() => Date.now());
  const pausado = pausadaEn !== null;

  useEffect(() => {
    if (terminaEn === null || pausado) return;
    const reloj = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(reloj);
  }, [terminaEn, pausado]);

  const restante = terminaEn === null ? 0 : restanteMs(terminaEn, desfase, pausadaEn, ahora);
  const anuncio = useAnuncio(terminaEn, restante, pausado, examen);

  if (terminaEn === null) return null;
  const ultimos = !pausado && restante <= ULTIMOS_MS;
  const proporcion = total && total > 0 ? Math.min(1, restante / total) : 0;
  const Icono = pausado ? Pause : ultimos ? AlarmClock : Timer;
  const nota = pausado ? "En pausa" : ultimos ? "Últimos segundos" : textoRestante(restante);

  return (
    <div className={`${estilos.temporizador} ${estilos[tamano]} ${ultimos ? estilos.ultimos : ""}`}>
      <Superficie className={estilos.pildora} role="timer" aria-label={textoRestante(restante)}>
        <Icono className={estilos.icono} aria-hidden="true" />
        <span className={estilos.tiempo} aria-hidden="true">
          {formatoReloj(restante)}
        </span>
        <span className={estilos.nota} aria-hidden="true">
          {nota}
        </span>
      </Superficie>
      <div className={estilos.barra} aria-hidden="true">
        <div className={estilos.relleno} style={{ width: `${proporcion * 100}%` }} />
      </div>
      <p className="oculto" aria-live="polite">
        {anuncio}
      </p>
    </div>
  );
}

type Aviso = {
  terminaEn: number | null;
  alcanzado: number | null;
  pausado: boolean;
  texto: string;
};

// Lo que se anuncia: al aparecer, en cada aviso y al pausar. Se calcula al dibujar, comparando
// con lo del dibujo anterior.
function useAnuncio(
  terminaEn: number | null,
  restante: number,
  pausado: boolean,
  examen: boolean,
): string {
  const [aviso, setAviso] = useState<Aviso>({
    terminaEn: null,
    alcanzado: null,
    pausado: false,
    texto: "",
  });
  const avisos = examen ? AVISOS_EXAMEN : AVISOS_PREGUNTA;
  // el aviso más chico que ya se alcanzó
  const alcanzado = avisos.filter((limite) => restante <= limite).at(-1) ?? null;

  if (aviso.terminaEn !== terminaEn || aviso.pausado !== pausado || aviso.alcanzado !== alcanzado) {
    let texto = aviso.texto;
    if (terminaEn !== null) {
      if (aviso.terminaEn !== terminaEn) texto = textoRestante(restante);
      else if (pausado && !aviso.pausado) texto = "En pausa";
      else if (alcanzado !== null && alcanzado !== aviso.alcanzado && restante > 0) {
        texto = textoRestante(alcanzado);
      }
    }
    setAviso({ terminaEn, alcanzado, pausado, texto });
  }
  return aviso.texto;
}
