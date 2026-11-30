import { Flame } from "lucide-react";
import type { PosicionJuego } from "../../tipos/contrato.ts";
import estilos from "./TablaPosiciones.module.css";

type PropsTablaPosiciones = {
  posiciones: PosicionJuego[];
  // cuántas filas: 5 en el proyector; todas en el panel
  maximo?: number;
  tamano?: "panel" | "proyector";
};

// Los primeros lugares del juego (docs/diseno.md, sección 4; spec F17, "Juego"). El nombre ya
// llega con "Participante N" si el docente lo ocultó. Las filas entran de abajo hacia arriba;
// con "reducir movimiento", sin animación.
export default function TablaPosiciones({
  posiciones,
  maximo,
  tamano = "panel",
}: PropsTablaPosiciones) {
  const filas = maximo === undefined ? posiciones : posiciones.slice(0, maximo);
  if (filas.length === 0) {
    return <p className={estilos.vacia}>Todavía no hay puntos.</p>;
  }
  return (
    <ol className={`${estilos.tabla} ${estilos[tamano]}`} aria-label="Tabla de posiciones">
      {filas.map((fila, i) => (
        <li
          key={fila.numero}
          className={estilos.fila}
          style={{ animationDelay: `${(filas.length - 1 - i) * 80}ms` }}
        >
          <span className={`${estilos.lugar} ${fila.lugar === 1 ? estilos.primero : ""}`}>
            <span className="oculto">Lugar </span>
            {fila.lugar}
          </span>
          <span className={estilos.nombre}>{fila.nombre}</span>
          {fila.racha >= 2 && (
            <span className={estilos.racha}>
              <Flame aria-hidden="true" />
              <span className="oculto">Racha de </span>
              {fila.racha}
            </span>
          )}
          <span className={estilos.puntos}>{fila.puntos} puntos</span>
        </li>
      ))}
    </ol>
  );
}
