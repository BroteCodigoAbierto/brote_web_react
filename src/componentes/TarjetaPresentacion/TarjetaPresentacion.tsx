import { Presentation, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Presentacion } from "../../tipos/contrato.ts";
import { formatearPeso } from "../../utilidades/imagenes.ts";
import Aviso from "../Aviso/Aviso.tsx";
import Boton from "../Boton/Boton.tsx";
import Dialogo from "../Dialogo/Dialogo.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./TarjetaPresentacion.module.css";

type PropsTarjetaPresentacion = {
  presentacion: Presentacion;
  // devuelve el mensaje si no se pudo
  alBorrar: () => Promise<string | null>;
};

// Una presentación del docente (docs/diseno.md, sección 4; spec F17). No se puede borrar si la
// usa una sala sin terminar.
export default function TarjetaPresentacion({ presentacion, alBorrar }: PropsTarjetaPresentacion) {
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const paginas = presentacion.paginas === 1 ? "1 página" : `${presentacion.paginas} páginas`;

  async function borrar() {
    setBorrando(true);
    const mensaje = await alBorrar();
    setBorrando(false);
    setConfirmando(false);
    setError(mensaje);
  }

  return (
    <Superficie className={estilos.tarjeta}>
      <div className={estilos.fila}>
        <span className={estilos.circulo} aria-hidden="true">
          <Presentation className={estilos.icono} />
        </span>
        <div className={estilos.textos}>
          <h3 className={estilos.titulo}>{presentacion.titulo}</h3>
          <p className={estilos.nota}>
            {paginas} · {formatearPeso(presentacion.peso)}
          </p>
        </div>
        <Boton
          variante="fantasma"
          tamano="chico"
          icono={Trash2}
          deshabilitado={presentacion.enUso}
          etiqueta={`Borrar ${presentacion.titulo}`}
          alPulsar={() => setConfirmando(true)}
        >
          Borrar
        </Boton>
      </div>
      {presentacion.enUso && <p className={estilos.nota}>La usa una sala sin terminar</p>}
      {error && <Aviso tono="error" texto={error} />}
      <Dialogo
        abierto={confirmando}
        titulo="¿Borrar la presentación?"
        texto={`"${presentacion.titulo}" dejará de estar en tu lista. Las salas que ya terminaron no cambian.`}
        textoConfirmar="Borrar"
        textoCancelar="Cancelar"
        enviando={borrando}
        alCancelar={() => setConfirmando(false)}
        alConfirmar={() => void borrar()}
      />
    </Superficie>
  );
}
