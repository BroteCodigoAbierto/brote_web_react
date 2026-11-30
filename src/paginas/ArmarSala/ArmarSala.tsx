import { ArrowLeft, Plus, Presentation, RotateCw } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import Aviso from "../../componentes/Aviso/Aviso.tsx";
import Boton from "../../componentes/Boton/Boton.tsx";
import CampoCasilla from "../../componentes/CampoCasilla/CampoCasilla.tsx";
import CampoSelector from "../../componentes/CampoSelector/CampoSelector.tsx";
import CampoTexto from "../../componentes/CampoTexto/CampoTexto.tsx";
import IndicadorCarga from "../../componentes/IndicadorCarga/IndicadorCarga.tsx";
import Insignia from "../../componentes/Insignia/Insignia.tsx";
import PasoLinea from "../../componentes/PasoLinea/PasoLinea.tsx";
import Superficie from "../../componentes/Superficie/Superficie.tsx";
import { datosTipo } from "../../editor/paleta.ts";
import { useEspacio } from "../../hooks/useEspacio.ts";
import { usePeticion } from "../../hooks/usePeticion.ts";
import { traerCurso } from "../../servicios/cursos.ts";
import {
  traerCursoEnEditor,
  traerCursosDelAutor,
  traerLeccionEnEditor,
} from "../../servicios/editor.ts";
import { traerMisGrupos } from "../../servicios/grupos.ts";
import { traerLeccion } from "../../servicios/lecciones.ts";
import { crearSala, leerErrorVivo, traerPresentaciones } from "../../servicios/vivo.ts";
import { ErrorHttp } from "../../servicios/api.ts";
import {
  CALIFICA_ACTIVIDAD,
  EN_VIVO_ACTIVIDAD,
  LIMITES_VIVO,
  MENSAJES_VIVO,
  MODOS_SALA,
  NOMBRE_MODO_SALA,
  type Actividad,
  type ModoSala,
  type PasoArmado,
  type RespuestaError,
} from "../../tipos/contrato.ts";
import {
  DESCRIPCION_MODO,
  ICONO_MODO,
  esRitmoPropio,
  resumenActividad,
  TIEMPOS_PREGUNTA,
  textoTiempo,
  type PasoEnArmado,
  type TiempoPaso,
} from "../../utilidades/vivo.ts";
import estilos from "./ArmarSala.module.css";

// Un curso que se puede usar: los del docente (en cualquier estado) y los de sus aulas.
type FuenteCurso = { id: string; titulo: string; propio: boolean; publicado: boolean };

type LeccionCargada = {
  id: string;
  titulo: string;
  actividades: Actividad[];
};

type CursoCargado = { id: string; publicado: boolean; lecciones: LeccionCargada[] };

let siguienteId = 0;
function nuevoId(): string {
  siguienteId += 1;
  return `paso-${siguienteId}`;
}

// Las lecciones de un curso con todas sus actividades: las publicadas si el curso está publicado
// (el editor no abre un curso publicado) y las del editor si es un borrador suyo.
async function cargarCurso(fuente: FuenteCurso): Promise<CursoCargado> {
  if (fuente.propio && !fuente.publicado) {
    const { curso } = await traerCursoEnEditor(fuente.id);
    const lecciones = await Promise.all(
      curso.lecciones.map((l) => traerLeccionEnEditor(fuente.id, l.id)),
    );
    return {
      id: fuente.id,
      publicado: curso.estado === "publicado",
      lecciones: lecciones.map(({ leccion }) => ({
        id: leccion.id,
        titulo: leccion.titulo,
        actividades: leccion.actividades,
      })),
    };
  }
  const { curso } = await traerCurso(fuente.id);
  const lecciones = await Promise.all(curso.lecciones.map((l) => traerLeccion(fuente.id, l.id)));
  return {
    id: fuente.id,
    publicado: true,
    lecciones: lecciones.map(({ leccion }) => ({
      id: leccion.id,
      titulo: leccion.titulo,
      actividades: leccion.actividades,
    })),
  };
}

type EstadoLeccion = { titulo: string; cuenta: boolean; motivo: string | null };

// "Contar como avance del curso" (spec F17): cuenta una lección de un curso publicado con
// preguntas, todas de las que sirven en vivo y todas en la línea de tiempo. Lo mismo que calcula
// el backend al crear la sala.
function leccionesDelAvance(
  pasos: PasoEnArmado[],
  cursos: Map<string, CursoCargado>,
): EstadoLeccion[] {
  const usadas = new Map<string, { idCurso: string; indices: Set<number> }>();
  for (const paso of pasos) {
    if (paso.tipo !== "actividad") continue;
    const entrada = usadas.get(paso.idLeccion) ?? { idCurso: paso.idCurso, indices: new Set() };
    entrada.indices.add(paso.indiceActividad);
    usadas.set(paso.idLeccion, entrada);
  }
  const resultado: EstadoLeccion[] = [];
  for (const [idLeccion, { idCurso, indices }] of usadas) {
    const curso = cursos.get(idCurso);
    const leccion = curso?.lecciones.find((l) => l.id === idLeccion);
    if (!curso || !leccion) continue;
    const preguntas = leccion.actividades
      .map((actividad, i) => (CALIFICA_ACTIVIDAD[actividad.tipo] ? i : -1))
      .filter((i) => i >= 0);
    const faltan = preguntas.filter((i) => !indices.has(i)).length;
    const noSirven = preguntas.some(
      (i) => EN_VIVO_ACTIVIDAD[leccion.actividades[i]!.tipo] !== "pregunta",
    );
    const motivo = !curso.publicado
      ? "su curso no está publicado"
      : preguntas.length === 0
        ? "no tiene preguntas"
        : noSirven
          ? "tiene preguntas que no se pueden hacer en vivo"
          : faltan > 0
            ? faltan === 1
              ? "falta 1 de sus preguntas"
              : `faltan ${faltan} de sus preguntas`
            : null;
    resultado.push({ titulo: leccion.titulo, cuenta: motivo === null, motivo });
  }
  return resultado;
}

// Armar una sala (spec F17, "Crear una sala"; docs/diseno.md, sección 5, "Armar una sala").
export default function ArmarSala() {
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const idAulaInicial = parametros.get("aula");
  const { organizacionesDocente } = useEspacio();
  const grupos = usePeticion(traerMisGrupos);
  const cursosAutor = usePeticion(traerCursosDelAutor);
  const presentaciones = usePeticion(traerPresentaciones);

  const [titulo, setTitulo] = useState("");
  const [modo, setModo] = useState<ModoSala>("claseGuiada");
  const [idAula, setIdAula] = useState<string | null>(idAulaInicial);
  const [idOrganizacion, setIdOrganizacion] = useState<string | null>(null);
  const [idCurso, setIdCurso] = useState<string | null>(null);
  const [cursos, setCursos] = useState<Map<string, CursoCargado>>(new Map());
  const [errorCurso, setErrorCurso] = useState<{ id: string; mensaje: string } | null>(null);
  const [idPresentacion, setIdPresentacion] = useState<string | null>(null);
  const [desde, setDesde] = useState("1");
  const [hasta, setHasta] = useState("");
  const [pasos, setPasos] = useState<PasoEnArmado[]>([]);
  const [tiempoSala, setTiempoSala] = useState<number | null>(null);
  const [tiempoTotal, setTiempoTotal] = useState("");
  const [cerrarAlResponderTodos, setCerrarAlResponderTodos] = useState(true);
  const [ordenAleatorio, setOrdenAleatorio] = useState(false);
  const [mostrarResultados, setMostrarResultados] = useState(true);
  const [contarComoAvance, setContarComoAvance] = useState(false);
  const [creando, setCreando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const aulas = useMemo(
    () => (grupos.datos?.grupos ?? []).filter((grupo) => grupo.esDocente),
    [grupos.datos],
  );
  const aula = aulas.find((a) => a.id === idAula) ?? null;

  const fuentes = useMemo<FuenteCurso[]>(() => {
    const propias = (cursosAutor.datos?.cursos ?? []).map((curso) => ({
      id: curso.id,
      titulo: curso.titulo,
      propio: true,
      publicado: curso.estado === "publicado",
    }));
    const ids = new Set(propias.map((f) => f.id));
    const deAulas = aulas
      .filter((a) => !ids.has(a.idCurso))
      .map((a) => ({ id: a.idCurso, titulo: a.tituloCurso, propio: false, publicado: true }))
      .filter((f, i, todas) => todas.findIndex((g) => g.id === f.id) === i);
    return [...propias, ...deAulas];
  }, [cursosAutor.datos, aulas]);

  // con un aula, su curso ya viene elegido (y su organización)
  const [aulaAplicada, setAulaAplicada] = useState<string | null>(null);
  if (aula && aulaAplicada !== aula.id) {
    setAulaAplicada(aula.id);
    setIdCurso(aula.idCurso);
    setIdOrganizacion(aula.organizacion?.id ?? null);
  }

  const fuente = fuentes.find((f) => f.id === idCurso) ?? null;
  const cursoCargado = idCurso ? (cursos.get(idCurso) ?? null) : null;

  const errorDelCurso = errorCurso && errorCurso.id === idCurso ? errorCurso.mensaje : null;
  const cargandoCurso = fuente !== null && !cursos.has(fuente.id) && errorDelCurso === null;

  // al elegir un curso, sus lecciones con sus actividades (una vez por curso)
  useEffect(() => {
    if (!fuente || cursos.has(fuente.id) || errorCurso?.id === fuente.id) return;
    let vigente = true;
    cargarCurso(fuente)
      .then((cargado) => {
        if (vigente) setCursos((antes) => new Map(antes).set(cargado.id, cargado));
      })
      .catch((error: unknown) => {
        if (vigente) setErrorCurso({ id: fuente.id, mensaje: leerErrorVivo(error) });
      });
    return () => {
      vigente = false;
    };
  }, [fuente, cursos, errorCurso]);

  const presentacion = (presentaciones.datos?.presentaciones ?? []).find(
    (p) => p.id === idPresentacion,
  );
  const conDiapositivas = pasos.some((p) => p.tipo === "diapositiva");
  const juego = modo === "juego";
  const examen = modo === "examen";
  const deshabilitado = creando;

  function cambiarModo(nuevo: ModoSala) {
    setModo(nuevo);
    if (nuevo === "juego" && tiempoSala === null) setTiempoSala(LIMITES_VIVO.tiempoPreguntaJuego);
    // en el juego no hay "Sin límite"
    if (nuevo === "juego") {
      setPasos((antes) =>
        antes.map((p) =>
          p.tipo === "actividad" && p.tiempo === null ? { ...p, tiempo: "sala" } : p,
        ),
      );
    }
  }

  function agregar(nuevos: PasoEnArmado[]) {
    setPasos((antes) => [...antes, ...nuevos].slice(0, LIMITES_VIVO.pasosMax));
    setErrores({});
  }

  function pasoDeActividad(leccion: LeccionCargada, indice: number): PasoEnArmado | null {
    const actividad = leccion.actividades[indice];
    if (!actividad || !idCurso || EN_VIVO_ACTIVIDAD[actividad.tipo] === "no") return null;
    return {
      id: nuevoId(),
      tipo: "actividad",
      idCurso,
      idLeccion: leccion.id,
      tituloLeccion: leccion.titulo,
      indiceActividad: indice,
      actividad,
      tiempo: "sala",
    };
  }

  function agregarLeccion(leccion: LeccionCargada) {
    agregar(
      leccion.actividades
        .map((_, i) => pasoDeActividad(leccion, i))
        .filter((p): p is PasoEnArmado => p !== null),
    );
  }

  function agregarDiapositivas() {
    if (!presentacion) return;
    const inicio = Number(desde);
    const fin = Number(hasta);
    if (
      !Number.isInteger(inicio) ||
      !Number.isInteger(fin) ||
      inicio < 1 ||
      fin > presentacion.paginas ||
      inicio > fin
    ) {
      setErrores({ diapositivas: `Elige páginas de la 1 a la ${presentacion.paginas}.` });
      return;
    }
    agregar(
      Array.from({ length: fin - inicio + 1 }, (_, i) => ({
        id: nuevoId(),
        tipo: "diapositiva" as const,
        pagina: inicio + i,
      })),
    );
  }

  function mover(indice: number, hacia: -1 | 1) {
    setPasos((antes) => {
      const destino = indice + hacia;
      if (destino < 0 || destino >= antes.length) return antes;
      const copia = [...antes];
      [copia[indice], copia[destino]] = [copia[destino]!, copia[indice]!];
      return copia;
    });
  }

  function cambiarTiempo(id: string, tiempo: TiempoPaso) {
    setPasos((antes) =>
      antes.map((p) => (p.id === id && p.tipo === "actividad" ? { ...p, tiempo } : p)),
    );
  }

  function quitar(id: string) {
    setPasos((antes) => antes.filter((p) => p.id !== id));
  }

  // el tiempo que de verdad lleva cada pregunta
  function tiempoDe(paso: PasoEnArmado): number | null {
    if (paso.tipo !== "actividad" || EN_VIVO_ACTIVIDAD[paso.actividad.tipo] !== "pregunta")
      return null;
    return paso.tiempo === "sala" ? tiempoSala : paso.tiempo;
  }

  function validar(): Record<string, string> {
    const campos: Record<string, string> = {};
    const largo = Array.from(titulo.trim()).length;
    if (largo === 0) campos.titulo = MENSAJES_VIVO.tituloVacio;
    else if (largo > LIMITES_VIVO.tituloMax) campos.titulo = MENSAJES_VIVO.tituloLargo;
    if (pasos.length < LIMITES_VIVO.pasosMin) campos.pasos = MENSAJES_VIVO.sinPasos;
    if (pasos.length > LIMITES_VIVO.pasosMax) campos.pasos = MENSAJES_VIVO.demasiadosPasos;
    const preguntas = pasos.filter(
      (p) => p.tipo === "actividad" && EN_VIVO_ACTIVIDAD[p.actividad.tipo] === "pregunta",
    );
    if (juego && preguntas.some((p) => tiempoDe(p) === null))
      campos.pasos = MENSAJES_VIVO.juegoSinTiempo;
    if (examen) {
      const total = tiempoTotal.trim() === "" ? null : Number(tiempoTotal);
      if (
        total !== null &&
        (!Number.isInteger(total) ||
          total < LIMITES_VIVO.tiempoTotalMin ||
          total > LIMITES_VIVO.tiempoTotalMax)
      ) {
        campos.tiempoTotal = `Escribe de ${LIMITES_VIVO.tiempoTotalMin} a ${LIMITES_VIVO.tiempoTotalMax} minutos.`;
      } else if (total === null && !preguntas.some((p) => tiempoDe(p) !== null)) {
        campos.tiempoTotal = MENSAJES_VIVO.examenSinTiempo;
      }
    }
    return campos;
  }

  async function crear(evento: FormEvent) {
    evento.preventDefault();
    const campos = validar();
    setErrores(campos);
    if (Object.keys(campos).length > 0) {
      setErrorGeneral(campos.pasos ?? campos.tiempoTotal ?? MENSAJES_VIVO.datosInvalidos);
      return;
    }
    setErrorGeneral(null);
    setCreando(true);
    const cuerpoPasos: PasoArmado[] = pasos.map((paso) =>
      paso.tipo === "diapositiva"
        ? { tipo: "diapositiva", pagina: paso.pagina }
        : {
            tipo: "actividad",
            idCurso: paso.idCurso,
            idLeccion: paso.idLeccion,
            indiceActividad: paso.indiceActividad,
            tiempo: tiempoDe(paso),
          },
    );
    try {
      const { sala } = await crearSala({
        titulo: titulo.trim(),
        modo,
        pasos: cuerpoPasos,
        idPresentacion: conDiapositivas ? idPresentacion : null,
        idGrupo: idAula,
        idOrganizacion: aula ? (aula.organizacion?.id ?? null) : idOrganizacion,
        configuracion: {
          cerrarAlResponderTodos,
          ordenAleatorio,
          tiempoTotal: examen && tiempoTotal.trim() !== "" ? Number(tiempoTotal) : null,
          mostrarResultados,
          contarComoAvance,
        },
      });
      void navegar(`/estudio/vivo/${sala.id}`);
    } catch (error) {
      setCreando(false);
      setErrorGeneral(leerErrorVivo(error));
      if (error instanceof ErrorHttp) {
        const cuerpo = error.cuerpo as Partial<RespuestaError> | null;
        if (cuerpo?.campos) setErrores(cuerpo.campos);
      }
    }
  }

  const avance = contarComoAvance ? leccionesDelAvance(pasos, cursos) : [];
  const cargandoDatos = grupos.cargando || cursosAutor.cargando || presentaciones.cargando;

  return (
    <section className={estilos.pagina}>
      <div>
        <Boton
          variante="enlace"
          tamano="chico"
          icono={ArrowLeft}
          alPulsar={() => navegar("/estudio?pestana=vivo")}
        >
          Estudio
        </Boton>
      </div>
      <h1 className={estilos.titulo}>Nueva sala</h1>

      {cargandoDatos ? (
        <IndicadorCarga />
      ) : (
        <form className={estilos.formulario} onSubmit={crear} noValidate>
          <Superficie className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Datos</h2>
            <CampoTexto
              id="titulo-sala"
              etiqueta="Título"
              valor={titulo}
              alCambiar={setTitulo}
              error={errores.titulo}
              maxLongitud={LIMITES_VIVO.tituloMax}
              deshabilitado={deshabilitado}
            />
            <fieldset className={estilos.modos} disabled={deshabilitado}>
              <legend className={estilos.etiqueta}>Modo</legend>
              {MODOS_SALA.map((opcion) => {
                const Icono = ICONO_MODO[opcion];
                return (
                  <label
                    key={opcion}
                    className={`${estilos.modo} ${modo === opcion ? estilos.modoElegido : ""}`}
                  >
                    <input
                      type="radio"
                      name="modo"
                      value={opcion}
                      checked={modo === opcion}
                      onChange={() => cambiarModo(opcion)}
                      className={estilos.radio}
                    />
                    <Icono className={estilos.iconoModo} aria-hidden="true" />
                    <span className={estilos.textoModo}>
                      <span className={estilos.nombreModo}>{NOMBRE_MODO_SALA[opcion]}</span>
                      <span className={estilos.descripcionModo}>{DESCRIPCION_MODO[opcion]}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <div className={estilos.dosColumnas}>
              <CampoSelector
                id="aula-sala"
                etiqueta="Aula (opcional)"
                valor={idAula}
                textoVacio="Sin aula: cualquiera con el código"
                opciones={aulas.map((a) => ({ valor: a.id, texto: a.nombre }))}
                alCambiar={setIdAula}
                deshabilitado={deshabilitado}
              />
              <CampoSelector
                id="organizacion-sala"
                etiqueta="Organización (opcional)"
                valor={aula ? (aula.organizacion?.id ?? null) : idOrganizacion}
                textoVacio="Sin organización"
                opciones={organizacionesDocente.map((o) => ({ valor: o.id, texto: o.nombre }))}
                alCambiar={setIdOrganizacion}
                ayuda={aula ? "La del aula." : undefined}
                deshabilitado={deshabilitado || aula !== null}
              />
            </div>
          </Superficie>

          <Superficie className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Contenido</h2>
            <div className={estilos.columnasContenido}>
              <div className={estilos.columna}>
                <h3 className={estilos.subtitulo}>Del curso</h3>
                <CampoSelector
                  id="curso-sala"
                  etiqueta="Curso"
                  valor={idCurso}
                  textoVacio="Elige un curso"
                  opciones={fuentes.map((f) => ({
                    valor: f.id,
                    texto: f.propio && !f.publicado ? `${f.titulo} (borrador)` : f.titulo,
                  }))}
                  alCambiar={setIdCurso}
                  deshabilitado={deshabilitado}
                />
                {cargandoCurso ? (
                  <IndicadorCarga />
                ) : errorDelCurso ? (
                  <div className={estilos.errorCurso}>
                    <Aviso tono="error" texto={errorDelCurso} />
                    <Boton
                      variante="secundario"
                      tamano="chico"
                      icono={RotateCw}
                      alPulsar={() => setErrorCurso(null)}
                    >
                      Reintentar
                    </Boton>
                  </div>
                ) : cursoCargado ? (
                  cursoCargado.lecciones.length === 0 ? (
                    <p className={estilos.nota}>Este curso todavía no tiene lecciones.</p>
                  ) : (
                    <ul className={estilos.lecciones}>
                      {cursoCargado.lecciones.map((leccion) => (
                        <li key={leccion.id} className={estilos.leccion}>
                          <div className={estilos.cabeceraLeccion}>
                            <h4 className={estilos.tituloLeccion}>{leccion.titulo}</h4>
                            <Boton
                              variante="secundario"
                              tamano="chico"
                              icono={Plus}
                              deshabilitado={
                                deshabilitado ||
                                leccion.actividades.every((a) => EN_VIVO_ACTIVIDAD[a.tipo] === "no")
                              }
                              etiqueta={`Agregar la lección ${leccion.titulo}`}
                              alPulsar={() => agregarLeccion(leccion)}
                            >
                              Agregar lección
                            </Boton>
                          </div>
                          <ul className={estilos.actividades}>
                            {leccion.actividades.map((actividad, i) => {
                              const tipo = datosTipo(actividad.tipo);
                              const Icono = tipo.icono;
                              const disponible = EN_VIVO_ACTIVIDAD[actividad.tipo] !== "no";
                              return (
                                <li key={i} className={estilos.actividad}>
                                  <Icono className={estilos.iconoActividad} aria-hidden="true" />
                                  <span className={estilos.textoActividad}>
                                    <span className={estilos.tipoActividad}>{tipo.etiqueta}</span>
                                    <span>{resumenActividad(actividad, 60)}</span>
                                  </span>
                                  {disponible ? (
                                    <Boton
                                      variante="fantasma"
                                      tamano="chico"
                                      icono={Plus}
                                      deshabilitado={deshabilitado}
                                      etiqueta={`Agregar ${tipo.etiqueta}: ${resumenActividad(actividad, 40)}`}
                                      alPulsar={() => {
                                        const paso = pasoDeActividad(leccion, i);
                                        if (paso) agregar([paso]);
                                      }}
                                    >
                                      Agregar
                                    </Boton>
                                  ) : (
                                    <Insignia>No disponible en vivo</Insignia>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <p className={estilos.nota}>
                    {fuentes.length === 0
                      ? "Todavía no tienes cursos. Crea uno en Mis cursos o usa el de un aula."
                      : "Elige un curso para ver sus lecciones."}
                  </p>
                )}
              </div>
              <div className={estilos.columna}>
                <h3 className={estilos.subtitulo}>De la presentación</h3>
                {(presentaciones.datos?.presentaciones ?? []).length === 0 ? (
                  <p className={estilos.nota}>
                    Sube un PDF en "Presentaciones" del Estudio para agregar diapositivas.
                  </p>
                ) : (
                  <>
                    <CampoSelector
                      id="presentacion-sala"
                      etiqueta="Presentación"
                      valor={idPresentacion}
                      textoVacio="Sin presentación"
                      opciones={(presentaciones.datos?.presentaciones ?? []).map((p) => ({
                        valor: p.id,
                        texto: `${p.titulo} (${p.paginas} p.)`,
                      }))}
                      alCambiar={(valor) => {
                        const elegida = (presentaciones.datos?.presentaciones ?? []).find(
                          (p) => p.id === valor,
                        );
                        setIdPresentacion(valor);
                        setDesde("1");
                        setHasta(elegida ? String(elegida.paginas) : "");
                      }}
                      ayuda={
                        conDiapositivas
                          ? "Quita las diapositivas de la línea de tiempo para cambiar de presentación."
                          : undefined
                      }
                      deshabilitado={deshabilitado || conDiapositivas}
                    />
                    {presentacion && (
                      <div className={estilos.rango}>
                        <CampoTexto
                          id="desde-sala"
                          etiqueta="Desde la página"
                          valor={desde}
                          alCambiar={(v) => setDesde(v.replace(/\D/g, ""))}
                          numerico
                          deshabilitado={deshabilitado}
                        />
                        <CampoTexto
                          id="hasta-sala"
                          etiqueta="Hasta la página"
                          valor={hasta}
                          alCambiar={(v) => setHasta(v.replace(/\D/g, ""))}
                          numerico
                          deshabilitado={deshabilitado}
                        />
                        <Boton
                          variante="secundario"
                          tamano="chico"
                          icono={Presentation}
                          deshabilitado={deshabilitado}
                          alPulsar={agregarDiapositivas}
                        >
                          Agregar diapositivas
                        </Boton>
                      </div>
                    )}
                    {errores.diapositivas && <Aviso tono="error" texto={errores.diapositivas} />}
                  </>
                )}
              </div>
            </div>
          </Superficie>

          <Superficie className={estilos.panel}>
            <div className={estilos.cabeceraPanel}>
              <h2 className={estilos.tituloPanel}>Línea de tiempo</h2>
              <p className={estilos.nota}>
                {pasos.length} de {LIMITES_VIVO.pasosMax} pasos
              </p>
            </div>
            {pasos.length === 0 ? (
              <p className={estilos.nota}>
                Agrega lecciones, actividades o diapositivas. Aquí puedes reordenarlas y darle a
                cada pregunta su tiempo.
              </p>
            ) : (
              <ol className={estilos.linea}>
                {pasos.map((paso, i) => (
                  <li key={paso.id}>
                    <PasoLinea
                      numero={i + 1}
                      paso={paso}
                      tiempoSala={tiempoSala}
                      conSinLimite={!juego}
                      alCambiarTiempo={(tiempo) => cambiarTiempo(paso.id, tiempo)}
                      alQuitar={() => quitar(paso.id)}
                      alSubir={() => mover(i, -1)}
                      alBajar={() => mover(i, 1)}
                      esPrimero={i === 0}
                      esUltimo={i === pasos.length - 1}
                      error={errores[`pasos.${i}`]}
                      deshabilitado={deshabilitado}
                    />
                  </li>
                ))}
              </ol>
            )}
            {contarComoAvance && avance.length > 0 && (
              <Aviso
                tono="info"
                titulo="Contarán como avance del curso:"
                texto={avance
                  .map((l) =>
                    l.cuenta ? `✓ ${l.titulo}` : `✗ ${l.titulo}: no cuenta, porque ${l.motivo}.`,
                  )
                  .join("\n")}
              />
            )}
          </Superficie>

          <Superficie className={estilos.panel}>
            <h2 className={estilos.tituloPanel}>Opciones</h2>
            <div className={estilos.dosColumnas}>
              <CampoSelector
                id="tiempo-sala"
                etiqueta="Tiempo por pregunta"
                valor={tiempoSala === null ? "sin" : String(tiempoSala)}
                opciones={[
                  ...(juego ? [] : [{ valor: "sin", texto: "Sin límite" }]),
                  ...TIEMPOS_PREGUNTA.map((s) => ({ valor: String(s), texto: textoTiempo(s) })),
                ]}
                alCambiar={(valor) =>
                  setTiempoSala(valor === null || valor === "sin" ? null : Number(valor))
                }
                ayuda="Cada pregunta puede tener el suyo en la línea de tiempo."
                deshabilitado={deshabilitado}
              />
              {examen && (
                <CampoTexto
                  id="tiempo-total-sala"
                  etiqueta="Tiempo total en minutos (opcional)"
                  valor={tiempoTotal}
                  alCambiar={(v) => setTiempoTotal(v.replace(/\D/g, ""))}
                  numerico
                  error={errores.tiempoTotal ?? errores["configuracion.tiempoTotal"]}
                  ayuda={`De ${LIMITES_VIVO.tiempoTotalMin} a ${LIMITES_VIVO.tiempoTotalMax}. Un examen necesita tiempo total, tiempo por pregunta o los dos.`}
                  deshabilitado={deshabilitado}
                />
              )}
            </div>
            <div className={estilos.casillas}>
              {!esRitmoPropio(modo) && (
                <CampoCasilla
                  id="cerrar-todos"
                  etiqueta="Cerrar cuando respondan todos"
                  ayuda="La pregunta se cierra en cuanto contestan todos los conectados."
                  valor={cerrarAlResponderTodos}
                  alCambiar={setCerrarAlResponderTodos}
                  deshabilitado={deshabilitado}
                />
              )}
              {esRitmoPropio(modo) && (
                <CampoCasilla
                  id="orden-aleatorio"
                  etiqueta="Orden aleatorio"
                  ayuda="Cada participante ve las preguntas en otro orden."
                  valor={ordenAleatorio}
                  alCambiar={setOrdenAleatorio}
                  deshabilitado={deshabilitado}
                />
              )}
              {examen && (
                <CampoCasilla
                  id="mostrar-resultados"
                  etiqueta="Mostrar resultados al terminar"
                  ayuda="Al terminar la sala, cada quien ve sus aciertos y la respuesta correcta de cada pregunta."
                  valor={mostrarResultados}
                  alCambiar={setMostrarResultados}
                  deshabilitado={deshabilitado}
                />
              )}
              <CampoCasilla
                id="contar-avance"
                etiqueta="Contar como avance del curso"
                ayuda="Al terminar, cada lección que quedó completa en la sala se registra como hecha, con sus aciertos."
                valor={contarComoAvance}
                alCambiar={setContarComoAvance}
                deshabilitado={deshabilitado}
              />
            </div>
          </Superficie>

          {errorGeneral && <Aviso tono="error" texto={errorGeneral} />}
          <div className={estilos.botones}>
            <Boton tipo="submit" enviando={creando} textoEnviando="Creando sala...">
              Crear sala
            </Boton>
          </div>
        </form>
      )}
    </section>
  );
}
