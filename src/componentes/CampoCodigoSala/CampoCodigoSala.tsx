import type { KeyboardEvent } from "react";
import { DIGITOS_CODIGO, limpiarCodigo } from "../../utilidades/vivo.ts";
import CampoTexto from "../CampoTexto/CampoTexto.tsx";
import estilos from "./CampoCodigoSala.module.css";

type PropsCampoCodigoSala = {
  valor: string;
  alCambiar: (valor: string) => void;
  // Enter con los 6 dígitos
  alEnviar: () => void;
  error?: string;
  deshabilitado?: boolean;
  autoFocus?: boolean;
};

// El código de 6 dígitos de una sala (docs/diseno.md, sección 4; spec F17).
export default function CampoCodigoSala({
  valor,
  alCambiar,
  alEnviar,
  error,
  deshabilitado = false,
  autoFocus = false,
}: PropsCampoCodigoSala) {
  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key !== "Enter" || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    if (valor.length === DIGITOS_CODIGO) alEnviar();
  }

  return (
    <div className={estilos.codigoSala} onKeyDown={alTeclear}>
      <CampoTexto
        id="codigo-sala"
        etiqueta="Código de la clase"
        valor={valor}
        alCambiar={(texto) => alCambiar(limpiarCodigo(texto))}
        error={error}
        numerico
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        deshabilitado={deshabilitado}
      />
    </div>
  );
}
