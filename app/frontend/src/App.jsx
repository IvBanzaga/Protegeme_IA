import { useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import MessageAnalyzer from './components/MessageAnalyzer.jsx';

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

export default function App() {
  const [activeTool, setActiveTool] = useState(null);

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
        {activeTool === 'message' ? (
          <MessageAnalyzer onBack={() => setActiveTool(null)} />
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
                    available={option.id === 'message'}
                    onSelect={() => setActiveTool(option.id)}
                  />
                </li>
              ))}
            </ul>
            <p className="stage-note">
              El análisis de mensajes ya está disponible. Las demás opciones se
              activarán en las siguientes etapas del proyecto.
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
