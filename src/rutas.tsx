import { createBrowserRouter } from "react-router";
import Layout from "./componentes/Layout/Layout.tsx";
import RutaProtegida from "./componentes/RutaProtegida/RutaProtegida.tsx";
import SoloSinSesion from "./componentes/SoloSinSesion/SoloSinSesion.tsx";
import ZonaConSesion from "./componentes/ZonaConSesion/ZonaConSesion.tsx";
import ArmarSala from "./paginas/ArmarSala/ArmarSala.tsx";
import Catalogo from "./paginas/Catalogo/Catalogo.tsx";
import DetalleCurso from "./paginas/DetalleCurso/DetalleCurso.tsx";
import Entrar from "./paginas/Entrar/Entrar.tsx";
import Estudio from "./paginas/Estudio/Estudio.tsx";
import Leccion from "./paginas/Leccion/Leccion.tsx";
import LienzoLeccion from "./paginas/LienzoLeccion/LienzoLeccion.tsx";
import MapaCurso from "./paginas/MapaCurso/MapaCurso.tsx";
import NoEncontrada from "./paginas/NoEncontrada/NoEncontrada.tsx";
import NuevoCurso from "./paginas/NuevoCurso/NuevoCurso.tsx";
import Panel from "./paginas/Panel/Panel.tsx";
import PanelSala from "./paginas/PanelSala/PanelSala.tsx";
import PerfilAutor from "./paginas/PerfilAutor/PerfilAutor.tsx";
import ProbarLeccionRevision from "./paginas/ProbarLeccionRevision/ProbarLeccionRevision.tsx";
import Proyector from "./paginas/Proyector/Proyector.tsx";
import Registro from "./paginas/Registro/Registro.tsx";
import ResultadosSala from "./paginas/ResultadosSala/ResultadosSala.tsx";
import RevisarCurso from "./paginas/RevisarCurso/RevisarCurso.tsx";
import SalaParticipante from "./paginas/SalaParticipante/SalaParticipante.tsx";
import UnirseSala from "./paginas/UnirseSala/UnirseSala.tsx";

// Mapa de rutas de la web (brote_specs/specs/01-navegacion.md y decisión 0020).
// Explorar cursos, perfiles de autor, espacios públicos y probar la primera lección
// están abiertos sin iniciar sesión; Mi aprendizaje, Estudio, Editor y Moderación
// requieren sesión mediante RutaProtegida. El aula en vivo (F17) exige sesión en todo: el
// panel, el proyector y la vista del participante van fuera del marco, como la lección.
export const enrutador = createBrowserRouter([
  {
    element: <SoloSinSesion />,
    children: [
      { path: "/entrar", element: <Entrar /> },
      { path: "/registro", element: <Registro /> },
    ],
  },
  {
    element: <ZonaConSesion />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: "/", element: <Catalogo /> },
          { path: "/o/:slug", element: <Catalogo /> },
          { path: "/cursos/enlace/:clave", element: <DetalleCurso /> },
          { path: "/cursos/:idCurso", element: <DetalleCurso /> },
          { path: "/autores/:idAutor", element: <PerfilAutor /> },
          {
            element: <RutaProtegida />,
            children: [
              { path: "/panel", element: <Panel /> },
              { path: "/estudio", element: <Estudio /> },
              { path: "/editor/nuevo", element: <NuevoCurso /> },
              { path: "/editor/:idCurso", element: <MapaCurso /> },
              { path: "/moderacion/:idCurso", element: <RevisarCurso /> },
              { path: "/vivo", element: <UnirseSala /> },
              { path: "/vivo/:codigo", element: <UnirseSala /> },
              { path: "/estudio/vivo/nueva", element: <ArmarSala /> },
              { path: "/estudio/vivo/:idSala/resultados", element: <ResultadosSala /> },
            ],
          },
          { path: "*", element: <NoEncontrada /> },
        ],
      },
      { path: "/cursos/:idCurso/lecciones/:idLeccion", element: <Leccion /> },
      {
        element: <RutaProtegida />,
        children: [
          { path: "/editor/:idCurso/lecciones/:idLeccion", element: <LienzoLeccion /> },
          { path: "/moderacion/:idCurso/lecciones/:idLeccion", element: <ProbarLeccionRevision /> },
          { path: "/vivo/sala/:idSala", element: <SalaParticipante /> },
          { path: "/estudio/vivo/:idSala", element: <PanelSala /> },
          { path: "/estudio/vivo/:idSala/proyector", element: <Proyector /> },
        ],
      },
    ],
  },
]);
