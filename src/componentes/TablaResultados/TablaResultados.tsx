import type { ReactNode } from "react";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./TablaResultados.module.css";

export type ColumnaResultados = {
  titulo: string;
  // números a la derecha
  numerica?: boolean;
};

// Una celda: texto, número, o un porcentaje con su barra.
export type CeldaResultados = string | number | { porcentaje: number } | ReactNode;

type PropsTablaResultados = {
  titulo: string;
  columnas: ColumnaResultados[];
  filas: { clave: string; celdas: CeldaResultados[] }[];
};

function esPorcentaje(celda: CeldaResultados): celda is { porcentaje: number } {
  return typeof celda === "object" && celda !== null && "porcentaje" in celda;
}

// Una tabla de resultados (docs/diseno.md, sección 4, "Aula en vivo del docente"; spec F17,
// "Terminar y resultados"). Se desplaza hacia los lados en pantallas angostas.
export default function TablaResultados({ titulo, columnas, filas }: PropsTablaResultados) {
  return (
    <Superficie className={estilos.contenedor}>
      <table className={estilos.tabla}>
        <caption className="oculto">{titulo}</caption>
        <thead>
          <tr>
            {columnas.map((columna) => (
              <th
                key={columna.titulo}
                scope="col"
                className={columna.numerica ? estilos.numerica : undefined}
              >
                {columna.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.clave}>
              {fila.celdas.map((celda, i) => (
                <td key={i} className={columnas[i]?.numerica ? estilos.numerica : undefined}>
                  {esPorcentaje(celda) ? (
                    <span className={estilos.porcentaje}>
                      <span>{celda.porcentaje} %</span>
                      <span className={estilos.pista} aria-hidden="true">
                        <span
                          className={estilos.relleno}
                          style={{ width: `${Math.min(100, Math.max(0, celda.porcentaje))}%` }}
                        />
                      </span>
                    </span>
                  ) : (
                    celda
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Superficie>
  );
}
