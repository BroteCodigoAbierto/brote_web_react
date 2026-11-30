import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { encode } from "uqr";
import { codigoEnGrupos, enlaceSinProtocolo } from "../../utilidades/vivo.ts";
import Boton from "../Boton/Boton.tsx";
import estilos from "./CodigoSala.module.css";

type PropsCodigoSala = {
  codigo: string;
  enlace: string;
  tamano?: "panel" | "proyector";
};

// Los módulos negros del QR como un solo trazo de SVG (uqr ya deja el margen de 4 módulos).
function trazoQr(enlace: string): { lado: number; trazo: string } {
  const { size, data } = encode(enlace, { ecc: "M", border: 4 });
  let trazo = "";
  data.forEach((fila, y) => {
    fila.forEach((negro, x) => {
      if (negro) trazo += `M${x},${y}h1v1h-1z`;
    });
  });
  return { lado: size, trazo };
}

// El código y el QR de una sala (docs/diseno.md, sección 4, "Aula en vivo del docente").
export default function CodigoSala({ codigo, enlace, tamano = "panel" }: PropsCodigoSala) {
  const { lado, trazo } = useMemo(() => trazoQr(enlace), [enlace]);
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // sin permiso de portapapeles: el enlace sigue a la vista
    }
  }

  return (
    <div className={`${estilos.codigoSala} ${estilos[tamano]}`}>
      <svg
        className={estilos.qr}
        viewBox={`0 0 ${lado} ${lado}`}
        role="img"
        aria-label="QR para entrar a la sala"
        shapeRendering="crispEdges"
      >
        <rect width={lado} height={lado} className={estilos.fondoQr} />
        <path d={trazo} className={estilos.modulos} />
      </svg>
      <div className={estilos.textos}>
        <p className={estilos.codigo}>
          <span className="oculto">Código: </span>
          {codigoEnGrupos(codigo)}
        </p>
        <p className={estilos.enlace}>{enlaceSinProtocolo(enlace)}</p>
        {tamano === "panel" && (
          <Boton
            variante="fantasma"
            tamano="chico"
            icono={copiado ? Check : Copy}
            alPulsar={() => void copiar()}
          >
            {copiado ? "Enlace copiado" : "Copiar enlace"}
          </Boton>
        )}
      </div>
    </div>
  );
}
