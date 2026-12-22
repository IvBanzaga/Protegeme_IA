import { useEffect, useState } from 'react';
import AnalyzeOption from './components/AnalyzeOption.jsx';
import Header from './components/Header.jsx';
import HelpModal from './components/HelpModal.jsx';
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
      'Pega un mensaje sospechoso recibido por SMS, WhatsApp u otras aplicaciones para detectar señales habituales de engaño.',
    scope: 'SMS, WhatsApp, Telegram o textos breves',
    actionLabel: 'Analizar mensaje',
  },
  {
    id: 'email',
    icon: 'mail',
    title: 'Analizar un correo electrónico',
    description:
      'Revisa el remitente, el asunto, el contenido y los enlaces de un correo inesperado para detectar indicios de phishing o suplantación.',
    scope: 'Remitente, asunto, cuerpo y enlaces',
    actionLabel: 'Analizar correo',
  },
  {
    id: 'url',
    icon: 'link',
    title: 'Comprobar un enlace',
    description:
      'Introduce una dirección web para analizar su estructura textual y detectar patrones sospechosos sin abrir ni visitar la página.',
    scope: 'Direcciones http:// o https:// como texto',
    actionLabel: 'Comprobar enlace',
  },
  {
    id: 'image',
    icon: 'image',
    title: 'Analizar una captura de pantalla',
    description:
      'Sube una imagen o captura para extraer su texto mediante OCR y revisar posibles señales de fraude digital.',
    scope: 'Capturas PNG, JPEG o WebP hasta 2 MB',
    actionLabel: 'Analizar captura',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Elige qué quieres revisar',
    detail:
      'Selecciona la herramienta adecuada y pega el texto, la dirección web o sube una captura nítida.',
  },
  {
    number: '02',
    title: 'Revisa los indicios con claridad',
    detail:
      'Te mostramos el nivel de riesgo orientativo, el resumen y las señales concretas encontradas en el contenido.',
  },
  {
    number: '03',
    title: 'Actúa con calma y seguridad',
    detail:
      'Sigue recomendaciones prácticas según hayas interactuado o no, siempre verificando por canales oficiales.',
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
  const [helpOpen, setHelpOpen] = useState(false);
  const ActiveTool = activeTool ? TOOL_COMPONENTS[activeTool] : null;

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTool]);

  return (
    <div className="app-shell">
      <Header
        activeTool={activeTool}
        onNavigate={setActiveTool}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <main className="page-container">
        {ActiveTool ? (
          <ActiveTool onBack={() => setActiveTool(null)} />
        ) : (
          <div className="home-view">
            <section className="hero" aria-labelledby="hero-title">
              <p className="hero-kicker">
                Prevención digital educativa · Análisis orientativo
              </p>
              <h1 id="hero-title">
                Detecta posibles amenazas digitales antes de confiar en ellas
              </h1>
              <p className="tagline">
                ¿Te ha llegado un aviso inesperado o un enlace dudoso? ProtegeMe AI te
                ayuda a identificar señales frecuentes de phishing, suplantación y
                fraude digital en lenguaje claro y sin tecnicismos.
              </p>
              <div className="hero-assurances" aria-label="Principios de uso">
                <span>Sin cuenta ni registro</span>
                <span aria-hidden="true">·</span>
                <span>No guarda tu contenido</span>
                <span aria-hidden="true">·</span>
                <span>Enlaces analizados sin abrirlos</span>
              </div>
            </section>

            <section className="options-section" aria-labelledby="options-title">
              <div className="section-heading">
                <h2 id="options-title">¿Qué quieres analizar hoy?</h2>
                <p className="section-lead">
                  Todas las herramientas están disponibles. Elige el formato que has
                  recibido para comenzar la revisión.
                </p>
              </div>

              <ul className="options-grid">
                {OPTIONS.map((option) => (
                  <li key={option.id}>
                    <AnalyzeOption
                      icon={option.icon}
                      title={option.title}
                      description={option.description}
                      scope={option.scope}
                      actionLabel={option.actionLabel}
                      available
                      onSelect={() => setActiveTool(option.id)}
                    />
                  </li>
                ))}
              </ul>
            </section>

            <section className="how-section" aria-labelledby="how-title">
              <div className="how-header">
                <h2 id="how-title">Cómo te ayuda el análisis</h2>
                <button
                  type="button"
                  className="inline-link-button"
                  onClick={() => setHelpOpen(true)}
                >
                  Consultar guía y niveles de riesgo
                </button>
              </div>

              <ol className="steps-grid">
                {STEPS.map((step) => (
                  <li key={step.number} className="step-item">
                    <span className="step-number">{step.number}</span>
                    <h3>{step.title}</h3>
                    <p>{step.detail}</p>
                  </li>
                ))}
              </ol>

              <p className="stage-note" role="note">
                El resultado es orientativo y ayuda a detectar indicios sospechosos,
                pero no confirma por sí solo que un contenido sea fraudulento ni
                garantiza que sea seguro.
              </p>
            </section>
          </div>
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p>
            ProtegeMe AI es una herramienta de orientación con fines educativos. No
            sustituye a tu banco, a un organismo oficial ni a un servicio técnico
            profesional.
          </p>
          <button
            type="button"
            className="footer-help-link"
            onClick={() => setHelpOpen(true)}
          >
            Guía de uso y privacidad
          </button>
        </div>
      </footer>

      <HelpModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
