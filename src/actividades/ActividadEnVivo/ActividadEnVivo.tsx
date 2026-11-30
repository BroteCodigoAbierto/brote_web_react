import { CircleAlert } from "lucide-react";
import { useMemo } from "react";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import type { PasoParticipante } from "../../tipos/contrato.ts";
import { leerActividad } from "../../utilidades/vivo.ts";
import { registroActividades } from "../registro.ts";
import type { ComponenteActividad, PropsEnVivo, ResultadoActividad } from "../tipos.ts";

export type PasoActividad = Extract<PasoParticipante, { tipo: "actividad" }>;

type PropsActividadEnVivo = {
  paso: PasoActividad;
  clave: string;
  enVivo: PropsEnVivo;
  // "Continuar" a ritmo propio
  alContinuar: (resultado: ResultadoActividad) => void;
};

function sinInteraccion() {}

// Una actividad en una sala (docs/diseno.md, sección 4; spec F17): desofusca la del paso con la
// clave del participante y monta el componente del registro con `enVivo`, el mismo de las
// lecciones. Las imágenes van por la ruta de la sala (ContextoImagenes, que pone la página).
export default function ActividadEnVivo({
  paso,
  clave,
  enVivo,
  alContinuar,
}: PropsActividadEnVivo) {
  const actividad = useMemo(
    () => leerActividad(paso.actividadOfuscada, clave),
    [paso.actividadOfuscada, clave],
  );

  if (!actividad || !Object.hasOwn(registroActividades, actividad.tipo)) {
    return (
      <EstadoVacio
        icono={CircleAlert}
        tono="error"
        titulo="No se pudo mostrar esta actividad."
        anunciar
      />
    );
  }
  // TypeScript no relaciona el tipo de la actividad con el de su componente
  const Componente = registroActividades[actividad.tipo] as ComponenteActividad;

  return (
    <Componente
      // cada paso empieza sin el estado del anterior
      key={paso.indice}
      actividad={actividad}
      alInteractuar={sinInteraccion}
      alTerminar={alContinuar}
      enVivo={enVivo}
    />
  );
}
