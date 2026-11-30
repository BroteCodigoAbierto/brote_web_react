import { CircleSlash } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Aviso from "../../componentes/Aviso/Aviso.tsx";
import Boton from "../../componentes/Boton/Boton.tsx";
import CampoCodigoSala from "../../componentes/CampoCodigoSala/CampoCodigoSala.tsx";
import EstadoVacio from "../../componentes/EstadoVacio/EstadoVacio.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import {
  esMensaje,
  esNoDisponibleVivo,
  leerErrorVivo,
  traerSalas,
  unirseASala,
} from "../../servicios/vivo.ts";
import { MENSAJES_VIVO } from "../../tipos/contrato.ts";
import { DIGITOS_CODIGO, limpiarCodigo } from "../../utilidades/vivo.ts";
import estilos from "./UnirseSala.module.css";

type Fallo = { mensaje: string; noDisponible: boolean; idPanel: string | null };

// Unirse a una clase (spec F17, "Unirse"; docs/diseno.md, sección 5, "Unirse"). Con /vivo/:codigo
// (el enlace o el QR) entra solo y reemplaza esta página por la de la sala.
export default function UnirseSala() {
  const { codigo: delEnlace } = useParams();
  const navegar = useNavigate();
  const inicial = limpiarCodigo(delEnlace ?? "");
  const [codigo, setCodigo] = useState(inicial);
  const [entrando, setEntrando] = useState(inicial.length === DIGITOS_CODIGO);
  const [fallo, setFallo] = useState<Fallo | null>(null);
  const intentado = useRef(false);

  async function entrar(valor: string) {
    if (valor.length !== DIGITOS_CODIGO) {
      setFallo({ mensaje: MENSAJES_VIVO.codigoInvalido, noDisponible: false, idPanel: null });
      return;
    }
    setEntrando(true);
    setFallo(null);
    try {
      const { idSala } = await unirseASala(valor);
      void navegar(`/vivo/sala/${idSala}`, { replace: true });
    } catch (error) {
      // el docente de la sala va a su panel
      let idPanel: string | null = null;
      if (esMensaje(error, MENSAJES_VIVO.esDocente)) {
        const salas = await traerSalas().catch(() => null);
        idPanel =
          salas?.salas.find((s) => s.codigo === valor && s.estado !== "terminada")?.id ?? null;
      }
      setFallo({ mensaje: leerErrorVivo(error), noDisponible: esNoDisponibleVivo(error), idPanel });
      setEntrando(false);
    }
  }

  // el enlace trae el código: se entra solo, una vez
  useEffect(() => {
    if (intentado.current || inicial.length !== DIGITOS_CODIGO) return;
    intentado.current = true;
    void entrar(inicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al llegar con el enlace
  }, []);

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    void entrar(codigo);
  }

  if (fallo?.noDisponible) {
    return (
      <EstadoVacio
        icono={CircleSlash}
        titulo={MENSAJES_VIVO.noDisponible}
        anunciar
        accion={<Link to="/">Ir a Explorar</Link>}
      />
    );
  }

  return (
    <Superficie className={estilos.tarjeta}>
      <div className={estilos.textos}>
        <h1 className={estilos.titulo}>Unirse a una clase</h1>
        <p className={estilos.subtitulo}>Escribe el código que ves en el proyector.</p>
      </div>
      <form className={estilos.formulario} onSubmit={alEnviar} noValidate>
        <CampoCodigoSala
          valor={codigo}
          alCambiar={(valor) => {
            setCodigo(valor);
            setFallo(null);
          }}
          alEnviar={() => void entrar(codigo)}
          error={fallo && !fallo.idPanel ? fallo.mensaje : undefined}
          deshabilitado={entrando}
          autoFocus={inicial.length !== DIGITOS_CODIGO}
        />
        {fallo?.idPanel && (
          <div className={estilos.docente}>
            <Aviso tono="info" texto={fallo.mensaje} />
            <Link to={`/estudio/vivo/${fallo.idPanel}`}>Abrir el panel</Link>
          </div>
        )}
        <Boton
          tipo="submit"
          anchoCompleto
          enviando={entrando}
          textoEnviando="Entrando a la sala…"
          deshabilitado={codigo.length !== DIGITOS_CODIGO}
        >
          Entrar
        </Boton>
      </form>
    </Superficie>
  );
}
