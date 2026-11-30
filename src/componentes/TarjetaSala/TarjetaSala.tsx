import { ArrowRight, Building2, GraduationCap, Users } from "lucide-react";
import { Link } from "react-router";
import { NOMBRE_MODO_SALA, type ResumenSala } from "../../tipos/contrato.ts";
import {
  ICONO_ESTADO_SALA,
  ICONO_MODO,
  NOMBRE_ESTADO_SALA,
  TONO_ESTADO_SALA,
} from "../../utilidades/vivo.ts";
import Insignia from "../Insignia/Insignia.tsx";
import Superficie from "../Superficie/Superficie.tsx";
import estilos from "./TarjetaSala.module.css";

type PropsTarjetaSala = { sala: ResumenSala };

const FECHA = new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" });

// Una sala en "En vivo" del Estudio (docs/diseno.md, sección 4; spec F17). Abre su panel o,
// terminada, sus resultados.
export default function TarjetaSala({ sala }: PropsTarjetaSala) {
  const terminada = sala.estado === "terminada";
  const destino = terminada ? `/estudio/vivo/${sala.id}/resultados` : `/estudio/vivo/${sala.id}`;
  return (
    <Superficie como={Link} to={destino} className={estilos.tarjeta}>
      <h3 className={estilos.titulo}>{sala.titulo}</h3>
      <div className={estilos.insignias}>
        <Insignia tono="primario" icono={ICONO_MODO[sala.modo]}>
          {NOMBRE_MODO_SALA[sala.modo]}
        </Insignia>
        <Insignia tono={TONO_ESTADO_SALA[sala.estado]} icono={ICONO_ESTADO_SALA[sala.estado]}>
          {NOMBRE_ESTADO_SALA[sala.estado]}
        </Insignia>
        {sala.aula && <Insignia icono={GraduationCap}>{sala.aula.nombre}</Insignia>}
        {!sala.aula && sala.organizacion && (
          <Insignia icono={Building2}>{sala.organizacion.nombre}</Insignia>
        )}
      </div>
      <p className={estilos.nota}>
        <Users className={estilos.icono} aria-hidden="true" />
        {sala.cantidadParticipantes === 1
          ? "1 participante"
          : `${sala.cantidadParticipantes} participantes`}
        {" · "}
        {FECHA.format(new Date(sala.terminadaEn ?? sala.creadaEn))}
      </p>
      <p className={estilos.accion}>
        {terminada ? "Ver resultados" : "Abrir panel"}
        <ArrowRight className={estilos.icono} aria-hidden="true" />
      </p>
    </Superficie>
  );
}
