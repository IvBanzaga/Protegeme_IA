import { useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import Header from './components/Header.jsx';
import HelpModal from './components/HelpModal.jsx';
import ToolModal from './components/ToolModal.jsx';
import MessageAnalyzer from './components/MessageAnalyzer.jsx';
import EmailAnalyzer from './components/EmailAnalyzer.jsx';
import UrlAnalyzer from './components/UrlAnalyzer.jsx';
import ImageAnalyzer from './components/ImageAnalyzer.jsx';

const OPTIONS = [
  {
    id: 'message',
    icon: 'message',
    title: 'Analizar un mensaje',
    titleId: 'message-title',
    description: 'SMS, WhatsApp o textos sospechosos.',
  },
  {
    id: 'email',
    icon: 'mail',
    title: 'Analizar un correo electrónico',
    titleId: 'email-title',
    description: 'Remitente, asunto, cuerpo y enlaces.',
  },
  {
    id: 'url',
    icon: 'link',
    title: 'Comprobar un enlace',
    titleId: 'url-title',
    description: 'Revisa una dirección web sin abrirla.',
  },
  {
    id: 'image',
    icon: 'image',
    title: 'Analizar una captura de pantalla',
    titleId: 'image-title',
    description: 'Extrae el texto por OCR y revísalo.',
  },
];

const TOOL_COMPONENTS = {
  message: MessageAnalyzer,
  email: EmailAnalyzer,
  url: UrlAnalyzer,
  image: ImageAnalyzer,
};

const TOOL_TITLE_IDS = {
  message: 'message-title',
  email: 'email-title',
  url: 'url-title',
  image: 'image-title',
};

export default function App() {
  const [activeTool, setActiveTool] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const ActiveTool = activeTool ? TOOL_COMPONENTS[activeTool] : null;

  return (
    <div className="app-shell">
      <Header
        activeTool={activeTool}
        onNavigate={setActiveTool}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <main className="launcher-stage">
        <section className="launcher-panel" aria-labelledby="launcher-title">
          <div className="launcher-heading">
            <h1 id="launcher-title">¿Qué quieres comprobar?</h1>
          </div>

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

          <p className="launcher-privacy" role="note">
            Todas las herramientas están disponibles · No guardamos tu contenido ·
            Análisis orientativo sin abrir enlaces.
          </p>
        </section>
      </main>

      <ToolModal
        isOpen={Boolean(ActiveTool)}
        labelledBy={activeTool ? TOOL_TITLE_IDS[activeTool] : undefined}
        onClose={() => setActiveTool(null)}
      >
        {ActiveTool && <ActiveTool onBack={() => setActiveTool(null)} />}
      </ToolModal>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
