import { useEffect, useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import Header from './components/Header.jsx';
import MobileBottomNav from './components/MobileBottomNav.jsx';
import SecurityTips from './components/SecurityTips.jsx';
import HelpModal from './components/HelpModal.jsx';
import HistoryView from './components/HistoryView.jsx';
import OfflineIndicator from './components/OfflineIndicator.jsx';
import ToolModal from './components/ToolModal.jsx';
import MessageAnalyzer from './components/MessageAnalyzer.jsx';
import EmailAnalyzer from './components/EmailAnalyzer.jsx';
import UrlAnalyzer from './components/UrlAnalyzer.jsx';
import ImageAnalyzer from './components/ImageAnalyzer.jsx';
import {
  HISTORY_STORAGE_KEY,
  addHistoryEntry,
  clearHistory,
  importHistoryFromJson,
  loadHistory,
  removeHistoryEntry,
} from './lib/history.js';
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
  history: 'history-title',
};

export default function App() {
  const [activeTool, setActiveTool] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState(() => loadHistory());

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    function handleStorageChange(event) {
      if (event.key === null || event.key === HISTORY_STORAGE_KEY) {
        setHistoryEntries(loadHistory());
      }
    }
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  function handleRecordAnalysis(entry) {
    setHistoryEntries(addHistoryEntry(entry));
  }

  function handleRemoveHistoryEntry(id) {
    setHistoryEntries(removeHistoryEntry(id));
  }

  function handleClearHistory() {
    setHistoryEntries(clearHistory());
  }

  function handleImportHistory(rawText) {
    const outcome = importHistoryFromJson(rawText);
    if (outcome.ok) {
      setHistoryEntries(outcome.entries);
    }
    return outcome;
  }

  const ActiveTool =
    activeTool && activeTool !== 'history' ? TOOL_COMPONENTS[activeTool] : null;
  const isModalOpen = activeTool === 'history' || Boolean(ActiveTool);

  return (
    <div className="app-shell">
      <Header
        activeTool={activeTool}
        onNavigate={setActiveTool}
        onOpenHelp={() => setHelpOpen(true)}
        historyCount={historyEntries.length}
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

          <SecurityTips />

          <div className="launcher-privacy" role="note">
            <div className="launcher-privacy-copy">
              <svg
                className="launcher-privacy-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <rect x="5" y="11" width="14" height="9.5" rx="2.2" />
                <path d="M8.25 11V7.75a3.75 3.75 0 1 1 7.5 0V11" />
              </svg>
              <p>
                Todas las herramientas están disponibles · Historial guardado
                exclusivamente en este navegador (sin sincronización entre
                dispositivos) · Análisis orientativo sin abrir enlaces
              </p>
            </div>
            <button
              type="button"
              className="launcher-history-button"
              onClick={() => setActiveTool('history')}
            >
              <span>Ver historial</span>
              {historyEntries.length > 0 && (
                <span className="launcher-history-count tabular-value">
                  {historyEntries.length}
                </span>
              )}
            </button>
          </div>
        </section>
      </main>

      <MobileBottomNav activeTool={activeTool} onNavigate={setActiveTool} />

      <ToolModal
        isOpen={isModalOpen}
        labelledBy={activeTool ? TOOL_TITLE_IDS[activeTool] : undefined}
        onClose={() => setActiveTool(null)}
      >
        {activeTool === 'history' ? (
          <HistoryView
            entries={historyEntries}
            onRemoveEntry={handleRemoveHistoryEntry}
            onClearHistory={handleClearHistory}
            onImportHistory={handleImportHistory}
            onOpenTool={(toolId) => setActiveTool(toolId)}
            onBack={() => setActiveTool(null)}
          />
        ) : (
          ActiveTool && (
            <ActiveTool
              onBack={() => setActiveTool(null)}
              onAnalysisComplete={handleRecordAnalysis}
            />
          )
        )}
      </ToolModal>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
      <OfflineIndicator />
    </div>
  );
}
