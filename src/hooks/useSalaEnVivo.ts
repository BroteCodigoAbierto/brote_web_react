import { useCallback, useEffect, useRef, useState } from "react";
import {
  esErrorDefinitivo,
  traerVistaSala,
  urlEventosSala,
  type CanalSala,
} from "../servicios/vivo.ts";
import type { VistaSala } from "../tipos/contrato.ts";
import { desfaseDe } from "../utilidades/reloj.ts";

// La sala en vivo de una pantalla (brote_specs, plan de F17, "Estado"). Pide la foto al entrar,
// abre el stream SSE con la cookie y guarda la última foto. Si el stream falla tres veces
// seguidas, sondea la misma foto cada 2 s y, cada 30 s, prueba abrir el stream otra vez.
//
// - "conectando": todavía no llega la primera foto.
// - "conectada": el stream está abierto.
// - "sondeo": sin stream, pero el sondeo trae fotos.
// - "reconectando": ni el stream ni el sondeo responden (se ve "Reconectando…").
export type ConexionSala = "conectando" | "conectada" | "sondeo" | "reconectando";

const FALLOS_ANTES_DE_SONDEAR = 3;
const CADA_SONDEO_MS = 2_000;
const REINTENTAR_STREAM_MS = 30_000;
const MUESTRAS_DESFASE = 10;

type Estado<V> = {
  vista: V | null;
  desfase: number;
  conexion: ConexionSala;
  // la sala no existe, no es suya o lo expulsaron: no se arregla reintentando
  error: unknown;
  // el stream avisó que se acabó (lo expulsaron o se borró la sala), con su mensaje
  fin: string | null;
};

const INICIAL: Estado<never> = {
  vista: null,
  desfase: 0,
  conexion: "conectando",
  error: null,
  fin: null,
};

export function useSalaEnVivo<V extends VistaSala>(idSala: string, canal: CanalSala = "panel") {
  const [estado, setEstado] = useState<Estado<V>>(INICIAL);
  const pedirFotoRef = useRef<() => Promise<boolean>>(() => Promise.resolve(false));

  useEffect(() => {
    let vigente = true;
    let fuente: EventSource | null = null;
    let fallos = 0;
    let sondeo: ReturnType<typeof setInterval> | null = null;
    let ultimoStream = 0;
    // la latencia solo hace más chico el desfase medido: el mayor de los últimos es el mejor
    const muestras: number[] = [];

    function recibir(vista: VistaSala, conexion?: ConexionSala) {
      if (!vigente) return;
      muestras.push(desfaseDe(vista.ahora));
      if (muestras.length > MUESTRAS_DESFASE) muestras.shift();
      const desfase = Math.max(...muestras);
      setEstado((antes) => {
        // una foto vieja (el sondeo y el stream se cruzaron) no pisa a una nueva
        const vieja = antes.vista !== null && vista.ahora < antes.vista.ahora;
        return {
          ...antes,
          vista: vieja ? antes.vista : (vista as V),
          desfase,
          error: null,
          conexion: conexion ?? antes.conexion,
        };
      });
    }

    function cambiarConexion(conexion: ConexionSala) {
      if (vigente)
        setEstado((antes) => (antes.conexion === conexion ? antes : { ...antes, conexion }));
    }

    function cerrarStream() {
      fuente?.close();
      fuente = null;
    }

    function detenerSondeo() {
      if (sondeo !== null) clearInterval(sondeo);
      sondeo = null;
    }

    function cerrarTodo() {
      vigente = false;
      cerrarStream();
      detenerSondeo();
    }

    async function pedirFoto(): Promise<boolean> {
      try {
        const vista = await traerVistaSala(idSala);
        // con el stream abierto, el sondeo no cambia la conexión
        recibir(vista, fuente?.readyState === EventSource.OPEN ? undefined : "sondeo");
        return true;
      } catch (error) {
        if (!vigente) return false;
        if (esErrorDefinitivo(error)) {
          cerrarTodo();
          setEstado((antes) => ({ ...antes, error }));
        } else if (fuente?.readyState !== EventSource.OPEN) {
          cambiarConexion("reconectando");
        }
        return false;
      }
    }
    pedirFotoRef.current = pedirFoto;

    function empezarSondeo() {
      if (sondeo !== null) return;
      sondeo = setInterval(() => {
        void pedirFoto().then((bien) => {
          if (bien && fuente === null && Date.now() - ultimoStream > REINTENTAR_STREAM_MS) {
            abrirStream();
          }
        });
      }, CADA_SONDEO_MS);
    }

    function abrirStream() {
      ultimoStream = Date.now();
      const nueva = new EventSource(urlEventosSala(idSala, canal), { withCredentials: true });
      fuente = nueva;
      nueva.addEventListener("open", () => {
        fallos = 0;
        detenerSondeo();
        cambiarConexion("conectada");
      });
      nueva.addEventListener("vista", (evento) => {
        fallos = 0;
        recibir(JSON.parse((evento as MessageEvent<string>).data) as VistaSala, "conectada");
      });
      nueva.addEventListener("fin", (evento) => {
        let mensaje = "";
        try {
          mensaje =
            (JSON.parse((evento as MessageEvent<string>).data) as { error?: string }).error ?? "";
        } catch {
          // sin mensaje
        }
        cerrarTodo();
        setEstado((antes) => ({ ...antes, fin: mensaje }));
      });
      nueva.addEventListener("error", () => {
        if (fuente !== nueva) return;
        fallos += 1;
        // cerrado del todo (un 4xx al abrir) o tres fallos: la foto dice si es definitivo
        if (nueva.readyState === EventSource.CLOSED || fallos >= FALLOS_ANTES_DE_SONDEAR) {
          cerrarStream();
          cambiarConexion("reconectando");
          void pedirFoto();
          empezarSondeo();
        } else {
          cambiarConexion("reconectando");
        }
      });
    }

    void pedirFoto().then((bien) => {
      if (!vigente) return;
      if (!bien) empezarSondeo();
      abrirStream();
    });

    return () => {
      vigente = false;
      cerrarStream();
      detenerSondeo();
      setEstado(INICIAL);
    };
  }, [idSala, canal]);

  const recargar = useCallback(() => {
    void pedirFotoRef.current();
  }, []);

  return { ...estado, recargar };
}
