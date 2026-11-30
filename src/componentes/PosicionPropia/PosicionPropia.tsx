import { Flame, Trophy } from "lucide-react";
import Insignia from "../Insignia/Insignia.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./PosicionPropia.module.css";

type PropsPosicionPropia = {
  lugar: number | null;
  // a mitad del juego no se sabe cuántos son: "Lugar {lugar}"
  total?: number | null;
  puntos: number;
  racha: number;
  // lo de la última pregunta
  ultimos?: { ganados: number; racha: number } | null;
  tamano?: "normal" | "grande";
};

// El lugar del participante en un juego (docs/diseno.md, sección 4; spec F17). Se anuncia al
// cambiar.
export default function PosicionPropia({
  lugar,
  total,
  puntos,
  racha,
  ultimos,
  tamano = "normal",
}: PropsPosicionPropia) {
  return (
    <Superficie className={`${estilos.posicion} ${estilos[tamano]}`}>
      <span className={estilos.circulo} aria-hidden="true">
        <Trophy className={estilos.icono} />
      </span>
      <div className={estilos.textos} aria-live="polite">
        {lugar !== null && (
          <p className={estilos.lugar}>{total ? `Lugar ${lugar} de ${total}` : `Lugar ${lugar}`}</p>
        )}
        <p className={estilos.puntos}>{puntos} puntos</p>
        {ultimos && (
          <p className={`${estilos.ultimos} ${ultimos.ganados > 0 ? estilos.gano : ""}`}>
            +{ultimos.ganados}
            {ultimos.racha > 0 && (
              <span className={estilos.bono}> · +{ultimos.racha} de racha</span>
            )}
          </p>
        )}
        {racha >= 2 && (
          <Insignia tono="acento" icono={Flame}>
            Racha de {racha}
          </Insignia>
        )}
      </div>
    </Superficie>
  );
}
