import { useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import Header from './components/Header.jsx';
import HelpModal from './components/HelpModal.jsx';
import ToolModal from './components/ToolModal.jsx';
import MessageAnalyzer from './components/MessageAnalyzer.jsx';
import EmailAnalyzer from './components/EmailAnalyzer.jsx';
import UrlAnalyzer from './components/UrlAnalyzer.jsx';
import ImageAnalyzer from './components/ImageAnalyzer.jsx';
import messageIllustration from './assets/images/tool_card_message_1797939865777.jpg';
import emailIllustration from './assets/images/tool_card_email_1797939867753.jpg';
import linkIllustration from './assets/images/tool_card_link_1797939866990.jpg';
import screenshotIllustration from './assets/images/tool_card_screenshot_1797939869613.jpg';

const OPTIONS = [
  {
    id: 'message',
    icon: 'message',
    shortLabel: 'Mensaje',
    title: 'Analizar un mensaje',
    imageSrc: messageIllustration,
  },
  {
    id: 'email',
    icon: 'mail',
    shortLabel: 'Correo',
    title: 'Analizar un correo electrónico',
    imageSrc: emailIllustration,
  },
  {
    id: 'url',
    icon: 'link',
    shortLabel: 'Enlace',
    title: 'Comprobar un enlace',
    imageSrc: linkIllustration,
  },
  {
    id: 'image',
    icon: 'image',
    shortLabel: 'Captura',
    title: 'Analizar una captura de pantalla',
    imageSrc: screenshotIllustration,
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
                  shortLabel={option.shortLabel}
                  title={option.title}
                  imageSrc={option.imageSrc}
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
