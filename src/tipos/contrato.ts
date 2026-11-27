// GENERADO desde brote_specs/contrato/contrato.ts (versión 0.15.0).
// No editar a mano: cambia la copia oficial y corre `npm run contrato:copiar` en brote_specs.

// Contrato de Brote: los tipos que viajan entre la API, la web y el móvil.
//
// Esta es la copia oficial. Los repos de código reciben una copia en
// src/tipos/contrato.ts con `npm run contrato:copiar`.
//
// Los tipos se agregan aquí cuando el plan de una feature los define
// (sección "Cambios al contrato"), no antes.

// ---------------------------------------------------------------------------
// Errores (F01): forma de toda respuesta de error de la API.
// ---------------------------------------------------------------------------

export type RespuestaError = {
  error: string;
  // solo en errores de formulario: nombre del campo del cuerpo → mensaje
  campos?: Record<string, string>;
};

// ---------------------------------------------------------------------------
// Cuentas y sesión (F01)
// ---------------------------------------------------------------------------

export type Usuario = {
  id: string;
  nombre: string;
  correo: string;
  creadoEn: string; // ISO 8601
  // moderación: su correo está en CORREOS_ADMINISTRADORES de la API (decisión 0018)
  esAdministrador: boolean;
};

export type RespuestaUsuario = {
  usuario: Usuario;
};

export type CuerpoCrearCuenta = {
  nombre: string;
  correo: string;
  contrasena: string;
};

export type CuerpoEntrar = {
  correo: string;
  contrasena: string;
};

// El móvil manda esta cabecera para recibir la sesión como token
// (cabecera `set-auth-token`) y no como cookie.
export const CABECERA_CLIENTE = { nombre: "X-Cliente", movil: "movil" } as const;
export const CABECERA_TOKEN = "set-auth-token";

// Longitudes en caracteres Unicode: Array.from(texto).length
export const LIMITES_CUENTA = {
  nombreMax: 50,
  correoMax: 254,
  contrasenaMin: 8,
  contrasenaMax: 128,
} as const;

// Una sola @, algo antes, dominio con al menos un punto que no está al inicio
// ni al final, sin espacios. Se aplica al correo ya recortado.
export const PATRON_CORREO = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export const MENSAJES_CUENTA = {
  datosInvalidos: "Revisa los datos marcados.",
  nombreVacio: "Escribe tu nombre.",
  nombreLargo: "El nombre puede tener hasta 50 caracteres.",
  correoVacio: "Escribe tu correo.",
  correoInvalido: "Escribe un correo válido.",
  correoRepetido: "Ya existe una cuenta con ese correo.",
  contrasenaVacia: "Escribe una contraseña.",
  contrasenaVaciaEntrar: "Escribe tu contraseña.",
  contrasenaCorta: "La contraseña debe tener al menos 8 caracteres.",
  contrasenaLarga: "La contraseña puede tener hasta 128 caracteres.",
  credencialesIncorrectas: "Correo o contraseña incorrectos.",
  sesionTerminada: "Tu sesión terminó. Vuelve a entrar.",
} as const;

// ---------------------------------------------------------------------------
// Catálogo de cursos (F02)
// ---------------------------------------------------------------------------

export type AutorCurso = {
  id: string;
  nombre: string; // nombre para mostrar actual del usuario
};

// El idioma de un curso (F14): el de la voz que lee las frases de escuchar y repetir. Las
// etiquetas son de BCP 47, que entienden la voz y los lectores de pantalla.
export const IDIOMAS_CURSO = ["es", "en", "fr", "pt", "de", "it", "ja", "zh", "ko"] as const;

export type IdiomaCurso = (typeof IDIOMAS_CURSO)[number];

// Cómo se escribe en una lista o en "Idioma: {idioma}". Dentro de una frase, en minúsculas.
export const NOMBRE_IDIOMA: Record<IdiomaCurso, string> = {
  es: "Español",
  en: "Inglés",
  fr: "Francés",
  pt: "Portugués",
  de: "Alemán",
  it: "Italiano",
  ja: "Japonés",
  zh: "Chino",
  ko: "Coreano",
};

// La variante que se prefiere para la voz y para marcar la frase (spec F14, "Supuestos").
// Si el dispositivo no la tiene, cualquier voz del idioma.
export const ETIQUETA_VOZ: Record<IdiomaCurso, string> = {
  es: "es-MX",
  en: "en-US",
  fr: "fr-FR",
  pt: "pt-BR",
  de: "de-DE",
  it: "it-IT",
  ja: "ja-JP",
  zh: "zh-CN",
  ko: "ko-KR",
};

// Categorías curadas para filtrar el catálogo (decisión 0020).
export const CATEGORIAS_CURSO = [
  "programacion",
  "idiomas",
  "matematicas",
  "ciencias",
  "herramientas",
  "arte",
  "otros",
] as const;

export type CategoriaCurso = (typeof CATEGORIAS_CURSO)[number];

export const NOMBRE_CATEGORIA: Record<CategoriaCurso, string> = {
  programacion: "Programación",
  idiomas: "Idiomas",
  matematicas: "Matemáticas",
  ciencias: "Ciencias",
  herramientas: "Herramientas",
  arte: "Arte y música",
  otros: "Otros",
};

export const NIVELES_CURSO = ["principiante", "intermedio", "avanzado"] as const;

export type NivelCurso = (typeof NIVELES_CURSO)[number];

export const NOMBRE_NIVEL: Record<NivelCurso, string> = {
  principiante: "Principiante",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
};

export const VISIBILIDADES_CURSO = ["publico", "enlacePrivado", "organizacion"] as const;

export type VisibilidadCurso = (typeof VISIBILIDADES_CURSO)[number];

export const NOMBRE_VISIBILIDAD: Record<VisibilidadCurso, string> = {
  publico: "Catálogo abierto",
  enlacePrivado: "Enlace privado",
  organizacion: "Solo mi organización",
};

export const ORDENES_CATALOGO = ["destacados", "recientes", "az"] as const;

export type OrdenCatalogo = (typeof ORDENES_CATALOGO)[number];

export const ASPECTOS_INTERFAZ = ["vidrio", "editorial"] as const;

export type AspectoInterfaz = (typeof ASPECTOS_INTERFAZ)[number];

export type ReferenciaOrganizacion = {
  id: string;
  slug: string;
  nombre: string;
  colorMarca: string | null;
};

// Lo que muestra la tarjeta de un curso en el catálogo.
export type ResumenCurso = {
  id: string;
  titulo: string;
  descripcion: string;
  autor: AutorCurso;
  cantidadLecciones: number;
  idPortada: string | null; // F13: sin ella, la portada generada
  idioma: IdiomaCurso; // F14 / F16
  categoria: CategoriaCurso; // F16
  nivel: NivelCurso; // F16
  daInsignia: boolean; // F08 / F16
  permiteFork: boolean; // F16
  completado: boolean; // F16: true si el usuario autenticado completó todas las lecciones
  organizacion: ReferenciaOrganizacion | null; // F16: silo opcional al que pertenece
};

export type ResumenLeccion = {
  id: string;
  titulo: string;
  posicion: number; // 1, 2, 3, ... en el orden del curso
  modulo: string | null; // F16: agrupación pedagógica opcional
};

export type CursoOrigen = {
  id: string;
  titulo: string;
  nombreAutor: string;
};

// El detalle agrega la lista de lecciones, ordenadas por posición.
// Desde F04, cada lección trae el progreso de quien pregunta.
export type DetalleCurso = ResumenCurso & {
  etiquetas: string[]; // F16
  visibilidad: VisibilidadCurso; // F16
  claveEnlace: string | null; // F16: solo visible para su autor o si se abrió con el enlace
  tambienPublico: boolean; // F16: curso de organización compartido al catálogo abierto
  cursoOrigen: CursoOrigen | null; // F16: atribución si nació de una bifurcación (fork)
  lecciones: LeccionDelCurso[];
};

export type RespuestaCatalogo = {
  cursos: ResumenCurso[];
  // se manda tal cual en ?despues= para pedir los siguientes; null si ya no hay más
  siguiente: string | null;
};

export type RespuestaCurso = {
  curso: DetalleCurso;
};

// Longitud de la búsqueda en caracteres Unicode: Array.from(texto).length
export const LIMITES_CATALOGO = {
  busquedaMax: 100,
  cursosPorCarga: 12,
} as const;

export const MENSAJES_CATALOGO = {
  busquedaLarga: "La búsqueda puede tener hasta 100 caracteres.",
  cargaInvalida: "No se pudieron cargar más cursos. Vuelve a buscar.",
  // mismo mensaje si el curso no existe o no está publicado
  cursoNoDisponible: "Este curso no existe o ya no está disponible.",
} as const;

// ---------------------------------------------------------------------------
// Imágenes (F13)
// ---------------------------------------------------------------------------

export const FORMATOS_IMAGEN = ["jpeg", "png", "webp", "gif"] as const;

export type FormatoImagen = (typeof FORMATOS_IMAGEN)[number];

export const TIPO_MIME_IMAGEN: Record<FormatoImagen, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

// Una imagen subida a un curso. Nunca cambia: otro archivo es otra imagen.
export type Imagen = {
  id: string;
  formato: FormatoImagen;
  ancho: number; // px
  alto: number; // px
  peso: number; // bytes
};

// Una imagen dentro de una actividad. Al guardar, el servidor reescribe los datos de
// Imagen con los suyos; el texto alternativo es del autor.
export type ImagenActividad = Imagen & {
  textoAlternativo?: string;
};

// POST /editor/cursos/:idCurso/imagenes
export type RespuestaImagen = {
  imagen: Imagen;
};

// GET RUTA_IMAGENES/:idImagen trae los bytes
export const RUTA_IMAGENES = "/imagenes";

// Lugar de una imagen dentro de ActividadTeoria.texto
export const MARCA_IMAGEN = "[imagen]";

// Pesos en bytes (MB de 1024 × 1024); longitudes en caracteres Unicode
export const LIMITES_IMAGENES = {
  pesoMax: 10 * 1024 * 1024, // JPEG, PNG y WebP, antes y después de reducirlos
  pesoGifMax: 5 * 1024 * 1024,
  ladoMax: 1600, // la web reduce las que no son GIF a esto
  imagenesTeoriaMax: 5,
  textoAlternativoMax: 200,
} as const;

export const MENSAJES_IMAGENES = {
  formatoInvalido: "Elige una imagen JPEG, PNG, WebP o GIF.",
  portadaGif: "La portada puede ser JPEG, PNG o WebP.",
  imagenPesada: "La imagen puede pesar hasta 10 MB.",
  gifPesado: "Un GIF puede pesar hasta 5 MB.",
  imagenIlegible: "No se pudo leer la imagen. Elige otra.",
  imagenGrande: "La imagen puede medir hasta 1600 px por lado.", // solo sin la web
  // solo sin la web: el editor le quita los datos ocultos y deja quieta una animación
  imagenSinPreparar:
    "La imagen trae datos ocultos o una animación. Súbela desde el editor de Brote.",
  subidaFallida: "No se pudo subir la imagen. Inténtalo de nuevo.",
  imagenFalta: "Elige una imagen.",
  imagenRepetida: "Esta imagen está repetida.",
  imagenNoEsta: "Esta imagen ya no está. Elige otra.",
  demasiadasImagenes: "El texto puede tener hasta 5 imágenes.",
  imagenesDeMas: "Hay más imágenes que marcas [imagen] en el texto. Quita las que sobran.",
  sinCargar: "No se pudo cargar la imagen",
  // GET /imagenes/:idImagen: mismo mensaje si no existe o no se puede ver
  imagenNoDisponible: "Esta imagen no existe o ya no está disponible.",
} as const;

// ---------------------------------------------------------------------------
// Archivos y audios (F14)
// ---------------------------------------------------------------------------

// Lo que comparten imágenes y audios (antes en LIMITES_IMAGENES y MENSAJES_IMAGENES).
export const LIMITES_ARCHIVOS = {
  pesoCursoMax: 200 * 1024 * 1024,
  pesoLeccionMax: 25 * 1024 * 1024, // el alumno los trae todos al abrirla
} as const;

export const MENSAJES_ARCHIVOS = {
  cursoLleno: "Este curso ya tiene 200 MB de archivos. Quita alguno y guarda para hacer espacio.",
  leccionPesada: "Los archivos de esta lección pesan más de 25 MB. Quita alguno.",
  esperarSubidas: "Espera a que terminen de subir los archivos.",
} as const;

export const FORMATOS_AUDIO = ["mp3", "m4a", "wav"] as const;

export type FormatoAudio = (typeof FORMATOS_AUDIO)[number];

// El que manda la web y con el que se sirve.
export const TIPO_MIME_AUDIO: Record<FormatoAudio, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
};

// Lo que acepta la subida: los navegadores no se ponen de acuerdo en cómo llamar a un M4A
// o a un WAV. El formato que cuenta es el de los bytes.
export const TIPOS_MIME_AUDIO_SUBIDA = [
  "audio/mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/vnd.wave",
] as const;

// Un audio de un curso, sin sus bytes.
export type Audio = {
  id: string;
  formato: FormatoAudio;
  duracion: number; // milisegundos
  peso: number; // bytes, ya sin sus datos ocultos
};

// POST /editor/cursos/:idCurso/audios
export type RespuestaAudio = {
  audio: Audio;
};

// GET RUTA_AUDIOS/:idAudio trae los bytes
export const RUTA_AUDIOS = "/audios";

export const LIMITES_AUDIOS = {
  pesoMax: 5 * 1024 * 1024, // el archivo que elige el autor
  duracionMax: 30_000, // ms; se compara redondeada a décimas
  grabacionMax: 30_000, // ms; lo que se graba el alumno
} as const;

export const MENSAJES_AUDIOS = {
  formatoInvalido: "Elige un audio MP3, M4A o WAV.",
  audioPesado: "El audio puede pesar hasta 5 MB.",
  audioLargo: "El audio puede durar hasta 30 segundos.",
  audioIlegible: "No se pudo leer el audio. Elige otro.",
  subidaFallida: "No se pudo subir el audio. Inténtalo de nuevo.",
  audioNoEsta: "Este audio ya no está. Elige otro.",
  // GET /audios/:idAudio: mismo mensaje si no existe o no se puede oír
  audioNoDisponible: "Este audio no existe o ya no está disponible.",
  // al cursar
  sinCargar: "No se pudo cargar el audio",
  noSono: "No se pudo reproducir la frase. Inténtalo de nuevo.",
  // {idioma} en minúsculas
  sinVoz:
    "Este dispositivo no tiene una voz en {idioma} para leer la frase. Puedes instalar una en sus ajustes.",
  sinPermiso: "Brote no tiene permiso para usar el micrófono. Puedes seguir sin grabarte.",
  permitirWeb: "Para grabarte, permite el micrófono en los ajustes del navegador.",
  permitirMovil: "Para grabarte, permite el micrófono en los ajustes del teléfono.",
  sinMicrofono: "No se encontró un micrófono. Puedes seguir sin grabarte.",
} as const;

// ---------------------------------------------------------------------------
// Lecciones y actividades (F03)
// ---------------------------------------------------------------------------

// Cada tipo de actividad es una variante identificada por `tipo`
// (constitución, principio IV). Agregar un tipo es: su variante aquí, su
// validación en el backend y su componente en la web y en el móvil.

export type ActividadTeoria = {
  tipo: "teoria";
  titulo?: string;
  texto: string; // párrafos separados por un renglón en blanco; cada MARCA_IMAGEN, una imagen
  codigo?: string; // bloque de código; las líneas con +, - o @@ se leen como diff
  puntosClave?: string[];
  imagenes?: ImagenActividad[]; // F13: una por cada MARCA_IMAGEN del texto, en orden
};

export type ActividadTarjeta = {
  tipo: "tarjeta";
  frente: string;
  reverso: string;
};

// Una opción es un texto, un símbolo que se muestra en grande (p. ej. "あ") o, desde F13,
// una imagen. Todas las de una pregunta son de la misma forma.
export type OpcionRespuesta = { texto: string } | { simbolo: string } | { imagen: ImagenActividad };

export type ActividadOpcionMultiple = {
  tipo: "opcionMultiple";
  pregunta: string;
  imagen?: ImagenActividad; // F13: la de la pregunta
  codigo?: string;
  opciones: OpcionRespuesta[]; // en el orden del autor; los clientes las mezclan
  correcta: number; // índice en `opciones`
};

export type EspacioRespuesta = {
  // en completar espacios, la primera es la que se muestra como respuesta esperada;
  // en el banco de palabras, son textos de `fichas`
  aceptadas: string[];
};

export type ActividadCompletarEspacios = {
  tipo: "completarEspacios";
  texto: string; // cada MARCA_ESPACIO es un espacio, en orden
  espacios: EspacioRespuesta[]; // uno por cada MARCA_ESPACIO del texto
};

export type ActividadPreguntaAbierta = {
  tipo: "preguntaAbierta";
  pregunta: string;
  solucion: string;
};

// Un elemento de relacionar: un texto o, desde F13, una imagen. Toda una columna de
// emparejar, y todos los elementos de ordenar, son de la misma forma.
export type ContenidoElemento = string | ImagenActividad;

export type ParejaEmparejar = {
  izquierda: ContenidoElemento;
  derecha: ContenidoElemento;
};

export type ActividadEmparejar = {
  tipo: "emparejar";
  consigna?: string; // sin ella, CONSIGNA_POR_DEFECTO
  parejas: ParejaEmparejar[]; // la izquierda va en este orden; los clientes mezclan la derecha
};

// Todos de texto o, desde F13, todos de imagen.
export type ElementoClasificar =
  | { texto: string; categoria: number } // índice en `categorias`
  | { imagen: ImagenActividad; categoria: number };

export type ActividadClasificar = {
  tipo: "clasificar";
  consigna?: string; // sin ella, CONSIGNA_POR_DEFECTO
  categorias: string[]; // en el orden del autor
  elementos: ElementoClasificar[]; // los clientes los mezclan
};

export type ActividadOrdenar = {
  tipo: "ordenar";
  consigna: string;
  elementos: ContenidoElemento[]; // en el orden correcto; los clientes los mezclan
};

export type ActividadBancoPalabras = {
  tipo: "bancoPalabras";
  consigna?: string; // sin ella, CONSIGNA_POR_DEFECTO
  texto: string; // cada MARCA_ESPACIO es un espacio, en orden
  fichas: string[]; // recortadas; se pueden repetir; los clientes las mezclan
  espacios: EspacioRespuesta[]; // uno por cada MARCA_ESPACIO del texto
};

// Los lenguajes de un reto de código (F12). Solo se muestran como etiqueta: no hay
// coloreado de sintaxis.
export const LENGUAJES_CODIGO = [
  "c",
  "css",
  "html",
  "javascript",
  "python",
  "sql",
  "bash",
  "otro",
] as const;

export type LenguajeCodigo = (typeof LENGUAJES_CODIGO)[number];

// Cómo se escribe cada uno. "otro" no se muestra al alumno.
export const NOMBRE_LENGUAJE: Record<LenguajeCodigo, string> = {
  c: "C",
  css: "CSS",
  html: "HTML",
  javascript: "JavaScript",
  python: "Python",
  sql: "SQL",
  bash: "Bash",
  otro: "Otro",
};

export type ActividadRetoCodigo = {
  tipo: "retoCodigo";
  consigna: string;
  lenguaje: LenguajeCodigo;
  codigoInicial?: string; // con lo que empieza el campo; sin él, vacío
  solucion: string; // se muestra al comprobar; el alumno se autoevalúa
};

export type ActividadTerminalSimulada = {
  tipo: "terminalSimulada";
  consigna: string;
  carpeta?: string; // va antes del $
  salidaPrevia?: string; // lo que la terminal ya muestra
  comandos: string[]; // las formas aceptadas; la primera se muestra como respuesta correcta
  salidaAcierto?: string; // se muestra si acierta
  pista?: string; // se muestra si falla
};

export type CommitGrafo = {
  nombre: string;
  padres: number[]; // índices de commits anteriores: ninguno el primero, dos un merge
};

export type RamaGrafo = {
  nombre: string;
  commit: number; // índice en `commits`
};

// HEAD apunta a una rama o, suelto, a un commit.
export type HeadGrafo = { rama: number } | { commit: number };

export type ActividadGrafoCommits = {
  tipo: "grafoCommits";
  consigna: string;
  commits: CommitGrafo[]; // del más antiguo al más nuevo; los clientes los acomodan
  ramas: RamaGrafo[]; // en el orden del autor: una fila por rama, de arriba abajo
  head?: HeadGrafo;
  respuesta: number; // índice en `commits`
  explicacion?: string; // se muestra al comprobar, acierte o no
};

// Escuchar y repetir (F14): oye la frase (su audio o la voz del dispositivo, en el idioma
// del curso), la dice, se graba si quiere y se autoevalúa.
export type ActividadEscucharRepetir = {
  tipo: "escucharRepetir";
  frase: string; // de una línea
  mostrarTexto: boolean; // false: el alumno la ve al comprobar
  audio?: Audio; // sin él, la voz del dispositivo
};

export type Actividad =
  | ActividadTeoria
  | ActividadTarjeta
  | ActividadOpcionMultiple
  | ActividadCompletarEspacios
  | ActividadPreguntaAbierta
  | ActividadEmparejar
  | ActividadClasificar
  | ActividadOrdenar
  | ActividadBancoPalabras
  | ActividadRetoCodigo
  | ActividadTerminalSimulada
  | ActividadGrafoCommits
  | ActividadEscucharRepetir;

export type TipoActividad = Actividad["tipo"];

// La lección que se cursa: lo del resumen más sus actividades, en orden.
export type DetalleLeccion = ResumenLeccion & {
  idioma: IdiomaCurso; // F14: el de su curso
  actividades: Actividad[];
};

export type RespuestaLeccion = {
  leccion: DetalleLeccion;
};

// Marca de un espacio dentro de ActividadCompletarEspacios.texto
export const MARCA_ESPACIO = "___";

// Lo que ve el alumno en una actividad sin consigna (F11). Ordenar siempre trae la suya.
export const CONSIGNA_POR_DEFECTO = {
  emparejar: "Empareja los conceptos",
  clasificar: "Clasifica cada elemento",
  bancoPalabras: "Completa con las fichas del banco",
} as const;

// Escuchar y repetir no lleva consigna del autor (F14).
export const CONSIGNA_ESCUCHAR_REPETIR = "Escucha y repite.";

// "Más lento" (F14), con la voz y con el audio propio.
export const VELOCIDAD_LENTA = 0.6;

// Longitudes en caracteres Unicode: Array.from(texto).length
export const LIMITES_ACTIVIDADES = {
  opcionesMin: 2,
  opcionesMax: 9, // en la web se eligen con las teclas 1 a 9
  respuestaEspacioMax: 100,
  respuestaAbiertaMax: 2000,
  // lo que escribe el autor (F05)
  tituloMax: 100,
  textoMax: 5000,
  codigoMax: 2000,
  puntosClaveMax: 10,
  puntoClaveMax: 200,
  frenteMax: 200,
  reversoMax: 1000,
  preguntaMax: 500,
  opcionTextoMax: 200,
  opcionSimboloMax: 4,
  textoEspaciosMax: 2000,
  espaciosMax: 20,
  aceptadasMax: 10,
  solucionMax: 2000,
  // actividades de relacionar (F11)
  consignaMax: 500,
  parejasMin: 3, // con 2, la regla de que nunca salen resueltas delataría la respuesta
  parejasMax: 8,
  parejaTextoMax: 200,
  categoriasMin: 2,
  categoriasMax: 4,
  categoriaMax: 100,
  elementosClasificarMin: 2,
  elementosClasificarMax: 12,
  elementoClasificarMax: 100,
  elementosOrdenarMin: 3, // igual que parejasMin
  elementosOrdenarMax: 10,
  elementoOrdenarMax: 200,
  espaciosBancoMax: 10,
  fichasMin: 2,
  fichasMax: 20,
  fichaMax: 100,
  // actividades de código y terminal (F12); la consigna usa consignaMax, el código
  // inicial codigoMax y la solución solucionMax
  respuestaCodigoMax: 2000, // lo que escribe el alumno
  carpetaMax: 100,
  salidaMax: 2000,
  comandosMax: 10,
  comandoMax: 200, // también lo que escribe el alumno
  pistaMax: 500,
  commitsMin: 2,
  commitsMax: 10,
  nombreCommitMax: 4, // cabe dentro del círculo
  columnasGrafoMax: 6, // con áreas de 44 px, cabe en un teléfono de 360 px
  ramasMax: 4,
  nombreRamaMax: 20,
  explicacionMax: 500,
  // escuchar y repetir (F14)
  fraseMax: 200,
} as const;

export const MENSAJES_LECCION = {
  // mismo mensaje si la lección no existe, es de otro curso o su curso no está publicado
  leccionNoDisponible: "Esta lección no existe o ya no está disponible.",
} as const;

// ---------------------------------------------------------------------------
// Progreso (F04)
// ---------------------------------------------------------------------------

// Qué tipos de actividad son preguntas: cuentan en "Acertaste {a} de {p}" y
// en el progreso. Al ser un Record, agregar un tipo a `Actividad` obliga a
// decidir aquí si se califica (principio IV).
export const CALIFICA_ACTIVIDAD: Record<TipoActividad, boolean> = {
  teoria: false,
  tarjeta: false,
  opcionMultiple: true,
  completarEspacios: true,
  preguntaAbierta: true,
  emparejar: true,
  clasificar: true,
  ordenar: true,
  bancoPalabras: true,
  retoCodigo: true,
  terminalSimulada: true,
  grafoCommits: true,
  escucharRepetir: true,
};

// La última vez que el alumno completó una lección.
export type ProgresoLeccion = {
  aciertos: number;
  preguntas: number; // 0 si la lección no tiene preguntas
  completadaEn: string; // ISO 8601
};

// Una lección en el detalle del curso, con el progreso de quien pregunta
// (null si no la ha completado).
export type LeccionDelCurso = ResumenLeccion & {
  progreso: ProgresoLeccion | null;
};

// PUT /cursos/:idCurso/lecciones/:idLeccion/progreso
export type CuerpoProgresoLeccion = {
  aciertos: number;
  preguntas: number;
};

export type RespuestaProgresoLeccion = {
  progreso: ProgresoLeccion;
  // F08: la insignia que ganó con esta lección; null si no ganó ninguna nueva
  insigniaNueva: InsigniaCurso | null;
};

// Un curso con al menos una lección completada por quien pregunta.
export type CursoEmpezado = ResumenCurso & {
  leccionesCompletadas: number; // de cantidadLecciones
  ultimoAvanceEn: string; // ISO 8601: la última lección completada, ordena la lista
};

export type RespuestaCursosEmpezados = {
  cursos: CursoEmpezado[]; // del avance más reciente al más antiguo
};

// ---------------------------------------------------------------------------
// Insignias (F08)
// ---------------------------------------------------------------------------

// Que el usuario completó un curso que daba insignia. Se dibuja con la portada del curso.
export type InsigniaCurso = {
  idCurso: string;
  titulo: string;
  idPortada: string | null; // la del curso; si no carga, la portada generada
  ganadaEn: string; // ISO 8601
};

// GET /usuarios/yo/insignias
export type RespuestaInsignias = {
  insignias: InsigniaCurso[]; // de la más reciente a la más antigua
};

export const MENSAJES_PROGRESO = {
  // el cuerpo no es un resultado válido, o no corresponde a la lección
  resultadoInvalido: "El resultado no corresponde a la lección.",
} as const;

// ---------------------------------------------------------------------------
// Editor de cursos (F05)
// ---------------------------------------------------------------------------

export type EstadoCurso = "borrador" | "enRevision" | "publicado";

// Un curso en "Cursos que creé" / Estudio.
export type CursoDelAutor = {
  id: string;
  titulo: string;
  estado: EstadoCurso;
  revisionRechazada: boolean; // la última revisión se rechazó; se va al enviarlo otra vez
  cantidadLecciones: number;
  idPortada: string | null; // F13
  categoria: CategoriaCurso; // F16
  nivel: NivelCurso; // F16
  visibilidad: VisibilidadCurso; // F16
  claveEnlace: string | null; // F16
  permiteFork: boolean; // F16
  organizacion: ReferenciaOrganizacion | null; // F16
};

export type RespuestaCursosDelAutor = {
  cursos: CursoDelAutor[]; // del que cambió más recientemente al más antiguo
};

// POST /editor/cursos y PUT /editor/cursos/:idCurso
export type CuerpoDatosCurso = {
  titulo: string;
  descripcion: string;
  // F13, solo en el PUT: sin él la portada no cambia; null la quita
  idPortada?: string | null;
  // F14: sin él no cambia; el POST sin él crea el curso en "es"
  idioma?: IdiomaCurso;
  // F08: sin él no cambia; el POST sin él crea el curso sin insignia
  daInsignia?: boolean;
  // F16: metadatos de exploración y silos opcionales
  categoria?: CategoriaCurso;
  nivel?: NivelCurso;
  etiquetas?: string[];
  visibilidad?: VisibilidadCurso;
  idOrganizacion?: string | null;
  tambienPublico?: boolean;
  permiteFork?: boolean;
};

// Una lección en el mapa del curso.
export type LeccionEnMapa = ResumenLeccion & {
  cantidadActividades: number;
};

export type CursoEnEditor = {
  id: string;
  titulo: string;
  descripcion: string;
  idioma: IdiomaCurso; // F14
  daInsignia: boolean; // F08
  categoria: CategoriaCurso; // F16
  nivel: NivelCurso; // F16
  etiquetas: string[]; // F16
  visibilidad: VisibilidadCurso; // F16
  claveEnlace: string | null; // F16
  idOrganizacion: string | null; // F16
  organizacion: ReferenciaOrganizacion | null; // F16
  tambienPublico: boolean; // F16
  permiteFork: boolean; // F16
  puedePublicarDirecto: boolean; // F16: enlacePrivado u organización donde no requiere revisión
  estado: EstadoCurso;
  revisionRechazada: boolean;
  motivoRechazo: string | null; // puede haber rechazo sin motivo
  portada: Imagen | null; // F13
  // F14: bytes de todas sus imágenes y sus audios, hasta LIMITES_ARCHIVOS.pesoCursoMax
  pesoArchivos: number;
  lecciones: LeccionEnMapa[]; // por posición
};

export type RespuestaCursoEnEditor = {
  curso: CursoEnEditor;
};

// POST /editor/cursos/:idCurso/lecciones
export type CuerpoNuevaLeccion = {
  titulo: string;
  modulo?: string | null; // F16
};

export type RespuestaLeccionEnMapa = {
  leccion: LeccionEnMapa;
};

// PUT /editor/cursos/:idCurso/lecciones-orden
export type CuerpoOrdenLecciones = {
  idsLecciones: string[]; // todas las del curso, en el orden nuevo
};

// La lección que se edita. `version` sube cada vez que se guarda.
export type LeccionEnEditor = DetalleLeccion & {
  version: number;
};

export type RespuestaLeccionEnEditor = {
  leccion: LeccionEnEditor;
};

// PUT /editor/cursos/:idCurso/lecciones/:idLeccion
export type CuerpoGuardarLeccion = {
  titulo: string;
  modulo?: string | null; // F16
  actividades: Actividad[];
  version: number; // la que el autor abrió
  reemplazar?: boolean; // true: guarda aunque haya una versión más nueva
};

// Longitudes en caracteres Unicode: Array.from(texto).length
export const LIMITES_CURSO = {
  tituloMax: 100,
  descripcionMax: 1000,
  leccionesMax: 100,
  etiquetasMax: 8,
  etiquetaMax: 30,
} as const;

export const LIMITES_LECCION = {
  tituloMax: 100,
  moduloMax: 80,
  actividadesMax: 50,
} as const;

export const MENSAJES_EDITOR = {
  datosInvalidos: "Revisa los datos marcados.",
  campoObligatorio: "Este campo es obligatorio.",
  // solo lo ve quien salta al cliente: los campos no dejan escribir de más
  textoLargo: "Este texto es más largo de lo permitido.",
  opcionRepetida: "Esta opción está repetida.",
  opcionCorrectaFalta: "Elige la opción correcta.",
  simboloLargo: "Un símbolo puede tener hasta 4 caracteres.",
  sinEspacios: "Agrega al menos un espacio con ___.",
  demasiadosEspacios: "El texto puede tener hasta 20 espacios.",
  gruposDeMas: "Hay más grupos de respuestas que espacios en el texto. Quita los que sobran.",
  // actividades de relacionar (F11)
  textoRepetido: "Este texto está repetido.",
  categoriaRepetida: "Esta categoría está repetida.",
  elementoRepetido: "Este elemento está repetido.",
  categoriaFalta: "Elige una categoría.",
  categoriaSinElementos: "Esta categoría no tiene elementos.",
  fichaFalta: "Marca al menos una ficha.",
  demasiadosEspaciosBanco: "El texto puede tener hasta 10 espacios.",
  fichasInsuficientes:
    "No alcanzan las fichas para llenar todos los espacios. Si una palabra va en dos, agrégala dos veces.",
  // actividades de código y terminal (F12)
  lenguajeFalta: "Elige un lenguaje.",
  comandoRepetido: "Este comando está repetido.",
  nombreCommitRepetido: "Este nombre ya lo tiene otro commit.",
  padreFalta: "Elige un padre.",
  segundoPadreIgual: "El segundo padre tiene que ser otro commit.",
  demasiadasColumnas:
    "El grafo puede tener hasta 6 commits seguidos de izquierda a derecha. Pon alguno en paralelo o quita alguno.",
  ramaRepetida: "Esta rama está repetida.",
  ramaHead: "Una rama no se puede llamar HEAD.",
  commitFalta: "Elige un commit.",
  respuestaFalta: "Elige la respuesta.",
  maxLecciones: "Un curso puede tener hasta 100 lecciones.",
  maxActividades: "Una lección puede tener hasta 50 actividades.",
  // al abrir una lección (403); al abrir, un 404 usa los mensajes de F02 y F03
  cursoPublicado: "Este curso está publicado y no se puede editar.",
  cursoEnRevision: "Este curso está en revisión y no se puede editar.",
  // al escribir (403 y 404)
  cursoPublicadoAlGuardar:
    "Este curso está publicado y no se puede editar. Tus cambios no se guardaron.",
  cursoEnRevisionAlGuardar:
    "Este curso está en revisión y no se puede editar. Tus cambios no se guardaron.",
  cursoEliminado: "Este curso ya no existe. Tus cambios no se guardaron.",
  leccionEliminada: "Esta lección ya no existe. Tus cambios no se guardaron.",
  // 409
  versionMasNueva: "Se guardó una versión más nueva de esta lección.",
  ordenDesactualizado: "El orden no coincide con las lecciones del curso.",
  // enviar y retirar (F06): 404, 409 y 400
  cursoNoExiste: "Este curso ya no existe.",
  estadoCambiado: "El estado de este curso cambió en otro lugar.",
  sinLecciones: "No se envió: el curso no tiene lecciones.",
  unaLeccionVacia: "No se envió: hay 1 lección sin actividades.",
  leccionesVacias: "No se envió: hay {n} lecciones sin actividades.", // {n} es 2 o más
  // F16
  noPermiteFork: "Este curso no permite bifurcaciones.",
  noPuedePublicarDirecto: "Este curso necesita pasar por revisión antes de publicarse.",
  organizacionNoPermitida: "No tienes permiso para publicar cursos en esa organización.",
  importacionInvalida: "El archivo JSON del curso no tiene un formato válido.",
} as const;

// ---------------------------------------------------------------------------
// Moderación (decisión 0018 y 0020): moderación global o delegada por organización.
// ---------------------------------------------------------------------------

// Un curso en "Cursos en revisión". GET /moderacion/cursos
export type CursoEnRevision = {
  id: string;
  titulo: string;
  descripcion: string;
  nombreAutor: string;
  cantidadLecciones: number;
  idPortada: string | null;
  enviadoEn: string; // ISO 8601: cuándo cambió por última vez, al enviarlo a revisión
  organizacion: ReferenciaOrganizacion | null; // F16
};

export type RespuestaCursosEnRevision = {
  cursos: CursoEnRevision[]; // del enviado hace más tiempo al más reciente
};

// GET /moderacion/cursos/:idCurso: todo el curso, para probar sus lecciones antes de
// decidir. Probar no registra progreso.
export type CursoEnModeracion = CursoEnRevision & {
  idioma: IdiomaCurso;
  daInsignia: boolean;
  lecciones: DetalleLeccion[]; // por posición, con sus actividades
};

export type RespuestaCursoEnModeracion = {
  curso: CursoEnModeracion;
};

// POST /moderacion/cursos/:idCurso/aprobacion: lo publica. Responde 204.

// POST /moderacion/cursos/:idCurso/rechazo: no se publica y vuelve a borrador; su autor
// ve "Revisión no aprobada" y el motivo (F06). Responde 204.
export type CuerpoRechazo = {
  motivo?: string; // sin él, o vacío, no hay motivo
};

export const LIMITES_MODERACION = {
  motivoMax: 1000, // el mismo del CHECK de la base (F06)
} as const;

export const MENSAJES_MODERACION = {
  soloAdministradores: "Solo un administrador puede hacer esto.",
  cursoNoExiste: "Este curso ya no existe.",
  yaNoEnRevision: "Este curso ya no está en revisión.",
  motivoLargo: "El motivo puede tener hasta 1000 caracteres.",
} as const;

// ---------------------------------------------------------------------------
// Configuración de instancia (decisión 0020): modo comunidad o self-hosted
// ---------------------------------------------------------------------------

export const MODOS_INSTANCIA = ["comunidad", "organizacion"] as const;

export type ModoInstancia = (typeof MODOS_INSTANCIA)[number];

export type ConfiguracionInstancia = {
  modoInstancia: ModoInstancia;
  nombreInstancia: string;
  slugOrganizacionFija: string | null;
  aulaEnVivo: boolean; // F17: esta instancia tiene salas en vivo (AULA_EN_VIVO=1)
};

export type RespuestaConfiguracion = {
  configuracion: ConfiguracionInstancia;
};

// ---------------------------------------------------------------------------
// Silos opcionales: Organizaciones / Espacios (decisión 0020)
// ---------------------------------------------------------------------------

export const ROLES_ORGANIZACION = ["dueno", "admin", "docente", "alumno"] as const;

export type RolOrganizacion = (typeof ROLES_ORGANIZACION)[number];

export const MODOS_ACCESO_ORGANIZACION = ["abierto", "codigo", "dominio"] as const;

export type ModoAccesoOrganizacion = (typeof MODOS_ACCESO_ORGANIZACION)[number];

export type OrganizacionPublica = {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  colorMarca: string | null;
  modoAcceso: ModoAccesoOrganizacion;
  cantidadMiembros: number;
  cantidadCursos: number;
};

export type OrganizacionPropia = OrganizacionPublica & {
  rol: RolOrganizacion;
  codigoAcceso: string | null;
  dominiosPermitidos: string[];
  requiereRevision: boolean;
};

export type CuerpoCrearOrganizacion = {
  nombre: string;
  slug: string;
  descripcion?: string;
  colorMarca?: string | null;
  modoAcceso?: ModoAccesoOrganizacion;
  dominiosPermitidos?: string[];
  requiereRevision?: boolean;
};

export type CuerpoUnirseOrganizacion = {
  codigo: string;
};

export type RespuestaOrganizacion = {
  organizacion: OrganizacionPropia;
};

export type RespuestaOrganizacionPublica = {
  organizacion: OrganizacionPublica;
  miRol: RolOrganizacion | null;
};

export type RespuestaOrganizaciones = {
  organizaciones: OrganizacionPropia[];
};

export const LIMITES_ORGANIZACION = {
  nombreMax: 80,
  slugMax: 48,
  descripcionMax: 500,
  codigoMax: 24,
} as const;

export const MENSAJES_ORGANIZACION = {
  noEncontrada: "Esta organización no existe o no tienes acceso.",
  slugOcupado: "Ese identificador ya está en uso. Prueba con otro.",
  slugInvalido: "Usa solo letras minúsculas, números y guiones (3 a 48 caracteres).",
  codigoInvalido: "No encontramos ninguna organización con ese código.",
  dominioNoPermitido: "Tu correo no pertenece a un dominio autorizado por esta organización.",
  sinPermiso: "No tienes permisos de administración en esta organización.",
} as const;

// ---------------------------------------------------------------------------
// Aulas / Grupos con seguimiento docente (decisión 0020)
// ---------------------------------------------------------------------------

export type GrupoResumen = {
  id: string;
  codigo: string;
  nombre: string;
  idCurso: string;
  tituloCurso: string;
  nombreDocente: string;
  esDocente: boolean;
  organizacion: ReferenciaOrganizacion | null;
  cantidadAlumnos: number;
  leccionesCompletadas?: number;
  cantidadLecciones?: number;
};

export type AvanceAlumnoGrupo = {
  idUsuario: string;
  nombre: string;
  correo: string;
  leccionesCompletadas: number;
  totalLecciones: number;
  aciertosTotales: number;
  preguntasTotales: number;
  ultimoAvanceEn: string | null;
};

export type RespuestaGrupos = {
  grupos: GrupoResumen[];
};

export type RespuestaGrupo = {
  grupo: GrupoResumen;
};

export type RespuestaAvanceGrupo = {
  grupo: GrupoResumen;
  alumnos: AvanceAlumnoGrupo[];
};

export type CuerpoCrearGrupo = {
  nombre: string;
  idCurso: string;
  idOrganizacion?: string | null;
};

export type CuerpoUnirseGrupo = {
  codigo: string;
};

export const LIMITES_GRUPO = {
  nombreMax: 80,
  codigoMax: 20,
} as const;

export const MENSAJES_GRUPO = {
  noEncontrado: "Este grupo no existe o no tienes acceso.",
  codigoInvalido: "No encontramos ningún grupo con ese código.",
  soloDocente: "Solo el docente del grupo puede consultar el avance.",
} as const;

// ---------------------------------------------------------------------------
// Reportes de error en actividades (decisión 0020)
// ---------------------------------------------------------------------------

export type ReporteActividad = {
  id: string;
  idCurso: string;
  tituloCurso: string;
  idLeccion: string;
  tituloLeccion: string;
  indiceActividad: number;
  mensaje: string;
  nombreAutorReporte: string;
  resuelto: boolean;
  creadoEn: string;
};

export type CuerpoReporteActividad = {
  indiceActividad: number;
  mensaje: string;
};

export type RespuestaReportes = {
  reportes: ReporteActividad[];
};

export const LIMITES_REPORTE = {
  mensajeMax: 600,
} as const;

export const MENSAJES_REPORTE = {
  mensajeVacio: "Describe el error que encontraste.",
  mensajeLargo: "El reporte puede tener hasta 600 caracteres.",
  noEncontrado: "Este reporte no existe.",
} as const;

// ---------------------------------------------------------------------------
// Perfil público de autor (decisión 0020)
// ---------------------------------------------------------------------------

export type PerfilAutor = {
  id: string;
  nombre: string;
  creadoEn: string;
  organizaciones: ReferenciaOrganizacion[];
  cursos: ResumenCurso[];
};

export type RespuestaPerfilAutor = {
  autor: PerfilAutor;
};

// ---------------------------------------------------------------------------
// Exportar, Importar JSON (F07) y Bifurcar / Fork (decisión 0020)
// ---------------------------------------------------------------------------

export type LeccionExportada = {
  titulo: string;
  modulo: string | null;
  actividades: Actividad[];
};

export type CursoExportado = {
  formato: "brote-curso-v1";
  titulo: string;
  descripcion: string;
  idioma: IdiomaCurso;
  categoria: CategoriaCurso;
  nivel: NivelCurso;
  etiquetas: string[];
  daInsignia: boolean;
  permiteFork: boolean;
  lecciones: LeccionExportada[];
};

export type CuerpoForkCurso = {
  idOrganizacion?: string | null;
  titulo?: string;
};

// ---------------------------------------------------------------------------
// Aula en vivo (F17, decisión 0021)
// ---------------------------------------------------------------------------

// Qué hace cada tipo de actividad en una sala. Al ser un Record, agregar un tipo a
// `Actividad` obliga a decidirlo aquí, como CALIFICA_ACTIVIDAD (principio IV).
// "pregunta": se contesta y la recalifica el servidor; "contenido": se muestra; "no": se salta.
export type UsoEnVivo = "pregunta" | "contenido" | "no";

export const EN_VIVO_ACTIVIDAD: Record<TipoActividad, UsoEnVivo> = {
  teoria: "contenido",
  tarjeta: "contenido",
  opcionMultiple: "pregunta",
  completarEspacios: "pregunta",
  preguntaAbierta: "no", // se autoevalúa
  emparejar: "pregunta",
  clasificar: "pregunta",
  ordenar: "pregunta",
  bancoPalabras: "pregunta",
  retoCodigo: "no", // se autoevalúa
  terminalSimulada: "pregunta",
  grafoCommits: "pregunta",
  escucharRepetir: "no", // se autoevalúa
};

// Lo que manda el participante al comprobar. Los índices son los de la actividad original
// (el cliente la desofuscó), no los de la pantalla mezclada.
export type RespuestaActividad =
  | { tipo: "opcionMultiple"; elegida: number } // índice en `opciones`
  | { tipo: "completarEspacios"; textos: string[] } // uno por espacio, como se escribió
  | { tipo: "emparejar"; parejas: { izquierda: number; derecha: number }[] } // índices en `parejas`
  | { tipo: "clasificar"; categorias: number[] } // por elemento, índice en `categorias`
  | { tipo: "ordenar"; orden: number[] } // índices de `elementos` en el orden del alumno
  | { tipo: "bancoPalabras"; fichas: number[] } // por espacio, índice en `fichas`
  | { tipo: "grafoCommits"; elegido: number } // índice en `commits`
  | { tipo: "terminalSimulada"; comando: string };

export const MODOS_SALA = ["claseGuiada", "juego", "ritmoPropio", "examen"] as const;

export type ModoSala = (typeof MODOS_SALA)[number];

export const NOMBRE_MODO_SALA: Record<ModoSala, string> = {
  claseGuiada: "Clase guiada",
  juego: "Juego",
  ritmoPropio: "Ritmo propio",
  examen: "Examen",
};

export type EstadoSala = "espera" | "enCurso" | "pausada" | "terminada";

// La fase de una pregunta a ritmo del docente; null en un paso de contenido.
export type FasePaso = "abierta" | "cerrada" | "revelada" | "posiciones";

export type ConfiguracionSala = {
  cerrarAlResponderTodos: boolean; // clase guiada y juego
  ordenAleatorio: boolean; // ritmo propio y examen
  tiempoTotal: number | null; // examen, en minutos
  mostrarResultados: boolean; // examen
  contarComoAvance: boolean; // F04/F08
};

// Un paso al armar la sala (POST /vivo/salas). El servidor copia la actividad de la lección.
export type PasoArmado =
  | { tipo: "diapositiva"; pagina: number } // 1, 2, 3, ...
  | {
      tipo: "actividad";
      idCurso: string;
      idLeccion: string;
      indiceActividad: number; // en `actividades` de la lección
      tiempo: number | null; // segundos; null sin límite
    };

export type CuerpoCrearSala = {
  titulo: string;
  modo: ModoSala;
  pasos: PasoArmado[];
  idPresentacion?: string | null;
  idGrupo?: string | null;
  idOrganizacion?: string | null;
  configuracion?: Partial<ConfiguracionSala>; // lo que falte, con los valores por defecto
};

// Un paso como lo ve el docente: con la actividad en claro.
export type PasoSala =
  | { tipo: "diapositiva"; pagina: number }
  | {
      tipo: "actividad";
      actividad: Actividad;
      uso: Exclude<UsoEnVivo, "no">;
      idCurso: string;
      idLeccion: string;
      tituloLeccion: string;
      indiceActividad: number;
      tiempo: number | null;
      saltado: boolean;
    };

// Una sala en "En vivo" del Estudio. GET /vivo/salas
export type ResumenSala = {
  id: string;
  codigo: string;
  titulo: string;
  modo: ModoSala;
  estado: EstadoSala;
  cantidadPasos: number;
  cantidadParticipantes: number;
  aula: { id: string; nombre: string } | null;
  organizacion: ReferenciaOrganizacion | null;
  creadaEn: string; // ISO 8601
  terminadaEn: string | null;
};

export type RespuestaSala = { sala: ResumenSala };
export type RespuestaSalas = { salas: ResumenSala[] }; // de la más reciente a la más antigua

// POST /vivo/unirse
export type CuerpoUnirse = { codigo: string };
export type RespuestaUnirse = { idSala: string };

// POST /vivo/salas/:id/ordenes. `version` es la de la última foto que vio el docente: si desde
// entonces se aplicó otra orden, 409 y esta no se aplica (un doble clic no hace dos veces lo
// mismo). Solo las órdenes suben la versión; lo que cambia solo (el cierre por tiempo) no.
export type OrdenDocente =
  | { tipo: "empezar" }
  | { tipo: "pausar" }
  | { tipo: "reanudar" }
  | { tipo: "siguiente" }
  | { tipo: "anterior" }
  | { tipo: "saltar" }
  | { tipo: "cerrarRespuestas" }
  | { tipo: "revelar" }
  | { tipo: "mostrarRespuestas" }
  | { tipo: "repetir" }
  | { tipo: "verPosiciones" }
  | { tipo: "voltear" }
  | { tipo: "bloquearEntrada"; bloqueada: boolean }
  | { tipo: "terminar" };

export type CuerpoOrden = { orden: OrdenDocente; version: number };

// POST /vivo/salas/:id/participantes/:idUsuario
export const TIEMPOS_EXTRA = [0, 25, 50, 100] as const; // porcentaje

export type CuerpoAccionParticipante =
  | { accion: "ocultarNombre" }
  | { accion: "mostrarNombre" }
  | { accion: "expulsar" }
  | { accion: "tiempoExtra"; porcentaje: (typeof TIEMPOS_EXTRA)[number] };

// POST /vivo/salas/:id/respuestas. Mandar la misma otra vez devuelve 200 sin cambiar nada.
export type CuerpoRespuestaEnVivo = { indicePaso: number; respuesta: RespuestaActividad };

// POST /vivo/salas/:id/avanzar (ritmo propio y examen). Pasa del paso `indicePaso` al
// siguiente; desde el último, entrega.
export type CuerpoAvanzar = { indicePaso: number };

// Lo que el servidor recalificó. null mientras el modo no lo deja ver (antes de revelar, o en
// el examen hasta terminar).
export type ResultadoRespuesta = { acierto: boolean | null; puntos: number | null };

export type RespuestaRespuestaEnVivo = { resultado: ResultadoRespuesta };

// --- Vistas: lo que llega por GET /vivo/salas/:id/vista y en cada evento -----------------

// Común a las dos vistas. `ahora` es la hora del servidor en ms (para el desfase del reloj);
// las horas de cierre van en ms desde la época.
type BaseVista = {
  version: number;
  ahora: number;
  sala: {
    id: string;
    codigo: string;
    titulo: string;
    modo: ModoSala;
    estado: EstadoSala;
    nombreDocente: string;
    entradaBloqueada: boolean;
    idPresentacion: string | null;
    paginasPresentacion: number | null;
    totalPasos: number;
    totalPreguntas: number;
    configuracion: ConfiguracionSala;
    // en pausa, desde cuándo: los relojes se quedan en terminaEn − pausadaEn
    pausadaEn: number | null;
  };
};

export type ParticipanteEnSala = {
  idUsuario: string;
  numero: number; // "Participante {numero}"
  nombre: string; // el real: solo lo ve el docente
  nombreOculto: boolean;
  conectado: boolean;
  tiempoExtra: number; // %
  respondioActual: boolean; // ritmo del docente
  posicion: number | null; // ritmo propio: en qué paso va (1, 2, ...)
  aciertos: number;
  preguntas: number; // las que ya cerraron para él
  puntos: number | null; // juego
  entregado: boolean; // examen
};

export type DistribucionRespuestas = {
  contestaron: number;
  conectados: number;
  aciertos: number;
  porOpcion: number[] | null; // opción múltiple y grafo: cuántos eligieron cada una
};

export type PosicionJuego = {
  lugar: number;
  numero: number;
  nombre: string; // ya con "Participante N" si está oculto
  puntos: number;
  racha: number;
};

export type VistaDocente = BaseVista & {
  vista: "docente";
  pasos: PasoSala[];
  actual: {
    indice: number;
    fase: FasePaso | null;
    abiertoEn: number | null;
    terminaEn: number | null; // en pausa, el reloj queda en terminaEn − sala.pausadaEn
    volteada: boolean;
    mostrarRespuestas: boolean;
  } | null; // null en espera y a ritmo propio
  paginaMaxima: number | null;
  participantes: ParticipanteEnSala[];
  respuestasActual: DistribucionRespuestas | null;
  posiciones: PosicionJuego[] | null; // juego, en "posiciones" y al terminar
};

// El paso que ve un participante. La actividad viaja ofuscada con su `clave`.
export type PasoParticipante =
  | { indice: number; posicion: number; tipo: "diapositiva"; pagina: number }
  | {
      indice: number; // en la línea de tiempo de la sala
      posicion: number; // en su recorrido: "Paso {posicion} de {totalPasos}"
      numeroPregunta: number | null; // "Pregunta 3 de 10"; null en contenido
      tipo: "actividad";
      uso: Exclude<UsoEnVivo, "no">;
      actividadOfuscada: string;
      fase: FasePaso | null; // ritmo del docente; a ritmo propio, "abierta" o "cerrada"
      abiertoEn: number | null;
      terminaEn: number | null; // ya con su tiempo extra; en pausa, ver sala.pausadaEn
      volteada: boolean;
      miRespuesta: { respuesta: RespuestaActividad; resultado: ResultadoRespuesta } | null;
    };

// Una pregunta en el resultado de un examen con "Mostrar resultados".
export type DetallePreguntaFinal = {
  actividadOfuscada: string;
  respuesta: RespuestaActividad | null; // null: no la contestó
  acierto: boolean;
};

export type FinalParticipante = {
  aciertos: number | null; // null en examen sin "Mostrar resultados"
  preguntas: number;
  puntos: number | null;
  lugar: number | null; // juego
  totalParticipantes: number;
  detalle: DetallePreguntaFinal[] | null; // examen con "Mostrar resultados"
};

export type VistaParticipante = BaseVista & {
  vista: "participante";
  clave: string; // para desofuscar; es de este participante
  yo: {
    idUsuario: string;
    nombre: string;
    puntos: number | null;
    racha: number | null;
    lugar: number | null; // juego, en "posiciones" y al terminar
    terminaEn: number | null; // examen: su tiempo total
    entregado: boolean;
  };
  paso: PasoParticipante | null; // null en espera, entregado o terminada
  paginaMaxima: number | null; // hasta dónde puede navegar por las diapositivas
  final: FinalParticipante | null; // al terminar la sala (o al entregar, a ritmo propio)
};

export type VistaSala = VistaDocente | VistaParticipante;

// GET /vivo/salas/:id/resultados (su docente)
export type ResultadoParticipante = {
  idUsuario: string;
  nombre: string;
  correo: string;
  aciertos: number;
  preguntas: number;
  sinContestar: number;
  puntos: number | null;
  entregado: boolean | null; // solo examen
};

export type ResultadoPregunta = {
  indicePaso: number;
  tipo: TipoActividad;
  resumen: string; // el inicio de la consigna o pregunta
  tituloLeccion: string;
  contestaron: number;
  aciertos: number;
  porcentajeAciertos: number; // 0 a 100, redondeado
  porOpcion: number[] | null;
};

export type ResultadosSala = {
  sala: ResumenSala;
  porParticipante: ResultadoParticipante[]; // por nombre
  porPregunta: ResultadoPregunta[]; // de la más fallada a la menos
};

// --- Presentaciones ----------------------------------------------------------------------

// POST /vivo/presentaciones?titulo=…&paginas=… con el PDF crudo (Content-Type: application/pdf)
export type Presentacion = {
  id: string;
  titulo: string;
  paginas: number;
  peso: number; // bytes
  subidaEn: string; // ISO 8601
  enUso: boolean; // la usa una sala sin terminar: no se puede borrar
};

export type RespuestaPresentacion = { presentacion: Presentacion };
export type RespuestaPresentaciones = { presentaciones: Presentacion[] };

// GET RUTA_PDFJS/pdf.min.mjs y RUTA_PDFJS/pdf.worker.min.mjs: pdf.js para la WebView del móvil
export const RUTA_PDFJS = "/vivo/pdfjs";

// --- Límites, puntos y mensajes ------------------------------------------------------------

// Longitudes en caracteres Unicode: Array.from(texto).length
export const LIMITES_VIVO = {
  tituloMax: 100,
  pasosMin: 1,
  pasosMax: 150,
  tiempoPreguntaMin: 10, // s
  tiempoPreguntaMax: 300,
  tiempoPreguntaJuego: 20, // el que propone el armado del juego
  tiempoTotalMin: 1, // min
  tiempoTotalMax: 240,
  participantesMax: 300,
  presentacionPesoMax: 25 * 1024 * 1024,
  presentacionPaginasMax: 200,
  presentacionesMax: 30,
  graciaRespuestaMs: 500,
  mensajesPorSegundo: 5,
  rafagaMensajes: 10,
  intentosUnirsePorMinuto: 10,
} as const;

// Modo juego (decisión del usuario, research de F17, punto 10)
export const PUNTOS_JUEGO = {
  aciertoMax: 1000, // al abrirse la pregunta
  aciertoMin: 500, // al cerrarse
  bonoRacha: 100, // por cada acierto anterior de la racha
  bonoRachaMax: 500,
} as const;

export const MENSAJES_VIVO = {
  noDisponible: "Esta instancia de Brote no tiene clases en vivo.",
  datosInvalidos: "Revisa los datos marcados.",
  tituloVacio: "Escribe un título.",
  tituloLargo: "El título puede tener hasta 100 caracteres.",
  sinPasos: "Agrega al menos un paso a la línea de tiempo.",
  demasiadosPasos: "La línea de tiempo puede tener hasta 150 pasos.",
  juegoSinTiempo: "En un juego, cada pregunta necesita tiempo.",
  examenSinTiempo: "Un examen necesita tiempo total, tiempo por pregunta o los dos.",
  actividadNoDisponible: "Esta actividad no está disponible en vivo.",
  cursoNoDisponible: "Este curso no existe o ya no está disponible.",
  paginaFueraDeRango: "Esa diapositiva no existe en la presentación.",
  // unirse
  codigoInvalido: "Escribe los 6 dígitos del código.",
  salaNoExiste: "No hay ninguna sala abierta con ese código.",
  entradaCerrada: "La entrada a esta sala está cerrada.",
  expulsado: "El docente te sacó de esta sala.",
  salaLlena: "Esta sala ya está llena.",
  soloAula: "Esta sala es solo para los alumnos de su aula.",
  soloOrganizacion: "Esta sala es solo para los miembros de su organización.",
  esDocente: "Eres el docente de esta sala.",
  examenEntregado: "Ya entregaste este examen.",
  // en la sala
  soloDocente: "Solo el docente de esta sala puede hacer esto.",
  salaNoDisponible: "Esta sala no existe o no tienes acceso.",
  salaCambio: "La sala cambió. Revisa antes de seguir.",
  ordenNoValida: "Esa acción no se puede hacer ahora.",
  tiempoAgotado: "Se acabó el tiempo de esta pregunta.",
  yaContestaste: "Ya contestaste esta pregunta.",
  respuestaInvalida: "La respuesta no corresponde a esta pregunta.",
  enPausa: "La sala está en pausa.",
  demasiadosMensajes: "Espera un momento.",
  // presentaciones
  noEsPdf: "Elige un archivo PDF.",
  pdfPesado: "El PDF puede pesar hasta 25 MB.",
  pdfIlegible: "No se pudo leer el PDF. Elige otro.",
  pdfSinPaginas: "El PDF no tiene páginas.",
  pdfDemasiadasPaginas: "El PDF puede tener hasta 200 páginas.",
  demasiadasPresentaciones: "Puedes tener hasta 30 presentaciones. Borra alguna para subir otra.",
  presentacionEnUso: "Esta presentación la usa una sala sin terminar.",
  presentacionNoDisponible: "Esta presentación no existe o no tienes acceso.",
  diapositivaNoCarga: "No se pudo mostrar esta diapositiva",
} as const;
