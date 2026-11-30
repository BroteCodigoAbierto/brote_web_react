import { Trophy } from "lucide-react";
import type { PosicionJuego } from "../../tipos/contrato.ts";
import estilos from "./Podio.module.css";

type PropsPodio = { posiciones: PosicionJuego[] };

// El orden en pantalla: el 2.º, el 1.º al centro y el 3.º; aparecen del 3.º al 1.º.
const ORDEN = [1, 0, 2];
const ALTO = ["100%", "72%", "52%"];
const DEMORA = ["720ms", "360ms", "0ms"];

// El final del juego en el proyector (docs/diseno.md, sección 4; spec F17, "Juego"). Con menos
// de 3 participantes, solo los que hay.
export default function Podio({ posiciones }: PropsPodio) {
  const tres = posiciones.slice(0, 3);
  return (
    <ol className={estilos.podio} aria-label="Podio">
      {ORDEN.filter((i) => tres[i]).map((i) => {
        const fila = tres[i]!;
        return (
          <li
            key={fila.numero}
            className={estilos.columna}
            style={{ height: ALTO[i], animationDelay: DEMORA[i] }}
          >
            <Trophy className={estilos.icono} aria-hidden="true" />
            <span className={estilos.lugar}>
              <span className="oculto">Lugar </span>
              {fila.lugar}
            </span>
            <span className={estilos.nombre}>{fila.nombre}</span>
            <span className={estilos.puntos}>{fila.puntos} puntos</span>
          </li>
        );
      })}
    </ol>
  );
}
