import { useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import MessageAnalyzer from './components/MessageAnalyzer.jsx';
import EmailAnalyzer from './components/EmailAnalyzer.jsx';
import UrlAnalyzer from './components/UrlAnalyzer.jsx';
import ImageAnalyzer from './components/ImageAnalyzer.jsx';

const OPTIONS = [
  {
    id: 'message',
    icon: 'message',
    title: 'Analizar un mensaje',
    description:
      'Pega un SMS, un mensaje de WhatsApp u otro texto que te resulte sospechoso.',
  },
  {
    id: 'email',
    icon: 'mail',
    title: 'Analizar un correo electrónico',
    description:
      'Revisa el remitente, el asunto y el contenido de un correo que no esperabas.',
  },
  {
    id: 'url',
    icon: 'link',
    title: 'Comprobar un enlace',
    description:
      'Pega una dirección web para revisar si esconde señales de engaño.',
  },
  {
    id: 'image',
    icon: 'image',
    title: 'Analizar una captura de pantalla',
    description:
      'Aporta una captura para intentar leer y revisar su texto.',
  },
];

const TOOL_COMPONENTS = {
  message: MessageAnalyzer,
  email: EmailAnalyzer,
  url: UrlAnalyzer,
  image: ImageAnalyzer,
};

export default function App() {
  const [activeTool, setActiveTool] = useState(null);
  const ActiveTool = activeTool ? TOOL_COMPONENTS[activeTool] : null;

  return (
    <div className="page">
      <header className="hero">
        <p className="badge">Prototipo educativo</p>
        <h1>ProtegeMe AI</h1>
        <p className="tagline">
          ¿Te ha llegado un mensaje inesperado? Ayúdate a reconocer posibles estafas
          y descubre qué hacer para protegerte.
        </p>
      </header>

      <main>
        {ActiveTool ? (
          <ActiveTool onBack={() => setActiveTool(null)} />
        ) : (
          <section className="options-section" aria-labelledby="options-title">
            <h2 id="options-title">¿Qué quieres analizar?</h2>
            <ul className="options-grid">
              {OPTIONS.map((option) => (
                <li key={option.id}>
                  <AnalyzeOption
                    icon={option.icon}
                    title={option.title}
                    description={option.description}
                    available
                    onSelect={() => setActiveTool(option.id)}
                  />
                </li>
              ))}
            </ul>
            <p className="stage-note">
              Todas las herramientas están disponibles. El resultado es orientativo y
              no confirma por sí solo que algo sea fraudulento ni seguro.
            </p>
          </section>
        )}
      </main>

      <footer className="footer">
        <p>
          Herramienta de orientación con fines de aprendizaje. No sustituye a tu banco,
          a un organismo oficial ni a un servicio técnico profesional.
        </p>
      </footer>
    </div>
  );
}
