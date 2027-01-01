import { useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import { ToolIcon } from './BrandLogo.jsx';
import ToolLayout from './ToolLayout.jsx';
import {
  HISTORY_TYPES,
  HISTORY_TYPE_META,
  MAX_HISTORY_IMPORT_BYTES,
  buildHistoryExportFilename,
  countHistoryByType,
  filterHistoryByType,
  formatHistoryTimestamp,
  serializeHistoryExport,
} from '../lib/history.js';

const RISK_LABELS = {
  low: 'Riesgo bajo',
  caution: 'Precaución',
  high: 'Riesgo alto',
  critical: 'Riesgo crítico',
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'Todos' },
  ...HISTORY_TYPES.map((type) => ({
    id: type,
    label: HISTORY_TYPE_META[type].pluralLabel,
  })),
];

function LocalStorageNotice() {
  return (
    <div className="history-local-notice" role="note">
      <span className="history-local-notice-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <rect x="5" y="11" width="14" height="9.5" rx="2.2" />
          <path d="M8.25 11V7.75a3.75 3.75 0 1 1 7.5 0V11" />
        </svg>
      </span>
      <p>
        <strong>Almacenamiento local exclusivo:</strong> este historial se guarda
        únicamente en este navegador (<code>localStorage</code>) y no se sincroniza
        con otros dispositivos.
      </p>
    </div>
  );
}

function buildImportSuccessMessage({ addedCount, duplicateCount, ignoredCount }) {
  const parts = [];
  if (addedCount === 1) {
    parts.push('Se importó 1 comprobación al historial local.');
  } else if (addedCount > 1) {
    parts.push(`Se importaron ${addedCount} comprobaciones al historial local.`);
  } else {
    parts.push('No había comprobaciones nuevas: todas ya existían en el historial.');
  }

  if (duplicateCount > 0 && addedCount > 0) {
    parts.push(
      duplicateCount === 1
        ? '1 duplicada se omitió.'
        : `${duplicateCount} duplicadas se omitieron.`,
    );
  }
  if (ignoredCount > 0) {
    parts.push(
      ignoredCount === 1
        ? '1 entrada no válida fue ignorada.'
        : `${ignoredCount} entradas no válidas fueron ignoradas.`,
    );
  }
  return parts.join(' ');
}

export default function HistoryView({
  entries = [],
  onRemoveEntry,
  onClearHistory,
  onImportHistory,
  onOpenTool,
  onBack,
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const counts = countHistoryByType(entries);
  const filteredEntries = filterHistoryByType(entries, activeFilter);
  const selectedEntry = selectedId
    ? entries.find((entry) => entry.id === selectedId) ?? null
    : null;

  function handleDeleteEntry(entryId) {
    if (selectedId === entryId) {
      setSelectedId(null);
    }
    setFeedback(null);
    onRemoveEntry?.(entryId);
  }

  function handleConfirmClear() {
    setSelectedId(null);
    setConfirmClear(false);
    setActiveFilter('all');
    setFeedback(null);
    onClearHistory?.();
  }

  function handleExportJson() {
    if (entries.length === 0) {
      return;
    }
    try {
      const jsonContent = serializeHistoryExport(entries);
      const blob = new Blob([jsonContent], {
        type: 'application/json;charset=utf-8',
      });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = buildHistoryExportFilename();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);

      setFeedback({
        type: 'success',
        message:
          entries.length === 1
            ? 'Se exportó 1 comprobación en formato .json.'
            : `Se exportaron ${entries.length} comprobaciones en formato .json.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'No se ha podido generar el archivo .json de exportación.',
      });
    }
  }

  function handleTriggerImport() {
    setConfirmClear(false);
    fileInputRef.current?.click();
  }

  async function handleImportFileChange(event) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) {
      return;
    }

    if (file.size > MAX_HISTORY_IMPORT_BYTES) {
      setFeedback({
        type: 'error',
        message: 'El archivo supera el tamaño máximo permitido (2 MB).',
      });
      return;
    }

    try {
      const rawText = await file.text();
      const outcome = onImportHistory?.(rawText);
      if (!outcome || !outcome.ok) {
        setFeedback({
          type: 'error',
          message:
            outcome?.error ||
            'No se ha podido importar el archivo JSON seleccionado.',
        });
        return;
      }
      setActiveFilter('all');
      setFeedback({
        type: 'success',
        message: buildImportSuccessMessage(outcome),
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'No se ha podido leer el archivo seleccionado.',
      });
    }
  }

  const selectedMeta = selectedEntry ? HISTORY_TYPE_META[selectedEntry.type] : null;

  return (
    <ToolLayout
      icon="history"
      titleId="history-title"
      title="Historial de comprobaciones"
      description="Lista cronológica común de mensajes, correos, enlaces y capturas."
      onBack={onBack}
      showResult={Boolean(selectedEntry)}
      onEditInput={() => setSelectedId(null)}
      editInputLabel="Volver al historial"
      result={
        selectedEntry &&
        selectedMeta && (
          <div className="history-detail-stack">
            <LocalStorageNotice />

            <div className="history-detail-context">
              <div className="history-detail-meta">
                <span
                  className={`history-type-chip history-type-chip--${selectedMeta.icon}`}
                >
                  <ToolIcon name={selectedMeta.icon} />
                  <span>{selectedMeta.label}</span>
                </span>
                <time
                  className="history-timestamp"
                  dateTime={selectedEntry.createdAt}
                >
                  {formatHistoryTimestamp(selectedEntry.createdAt)}
                </time>
              </div>
              <p
                className={`history-detail-input${
                  selectedEntry.type === 'url' ? ' history-detail-input--mono' : ''
                }`}
              >
                {selectedEntry.inputSummary}
              </p>
            </div>

            <AnalysisResult
              result={selectedEntry.result}
              onAnalyzeAnother={() => onOpenTool?.(selectedEntry.type)}
              onBack={onBack}
              analyzeAnotherLabel={selectedMeta.analyzeAnotherLabel}
            />
          </div>
        )
      }
    >
      <div className="history-panel">
        <LocalStorageNotice />

        <div className="history-transfer-bar">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Seleccionar archivo JSON de historial para importar"
            onChange={handleImportFileChange}
          />
          <button
            type="button"
            className="history-transfer-button"
            onClick={handleExportJson}
            disabled={entries.length === 0}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 4.5v10m0 0-3.5-3.5M12 14.5l3.5-3.5" />
              <path d="M4.5 16.5v1.25A2.25 2.25 0 0 0 6.75 20h10.5a2.25 2.25 0 0 0 2.25-2.25V16.5" />
            </svg>
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            className="history-transfer-button"
            onClick={handleTriggerImport}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 14.5v-10m0 0-3.5 3.5M12 4.5 15.5 8" />
              <path d="M4.5 16.5v1.25A2.25 2.25 0 0 0 6.75 20h10.5a2.25 2.25 0 0 0 2.25-2.25V16.5" />
            </svg>
            <span>Importar JSON</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`history-feedback history-feedback--${feedback.type}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            <p>{feedback.message}</p>
            <button
              type="button"
              className="history-feedback-close"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
            >
              ×
            </button>
          </div>
        )}

        <div
          className="history-filters"
          role="group"
          aria-label="Filtrar historial por tipo de comprobación"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = activeFilter === option.id;
            const count = counts[option.id] ?? 0;
            return (
              <button
                key={option.id}
                type="button"
                className={`history-filter-button${
                  isSelected ? ' history-filter-button--active' : ''
                }`}
                aria-pressed={isSelected}
                onClick={() => {
                  setActiveFilter(option.id);
                  setConfirmClear(false);
                }}
              >
                <span>{option.label}</span>
                <span className="history-filter-count tabular-value">{count}</span>
              </button>
            );
          })}
        </div>

        {entries.length > 0 && (
          <div className="history-toolbar">
            <p className="history-count-label">
              {filteredEntries.length === 1
                ? '1 comprobación guardada'
                : `${filteredEntries.length} comprobaciones guardadas`}
              {activeFilter !== 'all'
                ? ` en ${HISTORY_TYPE_META[activeFilter].pluralLabel.toLowerCase()}`
                : ''}
            </p>

            {confirmClear ? (
              <div className="history-clear-confirm" role="alert">
                <span>¿Borrar todo el historial local?</span>
                <button
                  type="button"
                  className="history-danger-button"
                  onClick={handleConfirmClear}
                >
                  Sí, borrar
                </button>
                <button
                  type="button"
                  className="history-cancel-button"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="history-clear-trigger"
                onClick={() => setConfirmClear(true)}
              >
                Vaciar historial
              </button>
            )}
          </div>
        )}

        {entries.length === 0 ? (
          <div className="history-empty-state">
            <span className="history-empty-icon" aria-hidden="true">
              <ToolIcon name="history" />
            </span>
            <h3>Aún no hay comprobaciones guardadas</h3>
            <p>
              Cuando analices un mensaje, correo, enlace o captura de pantalla,
              el resultado se guardará aquí en orden cronológico para que puedas
              consultarlo o exportarlo cuando quieras.
            </p>
            <div className="history-empty-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => onOpenTool?.('message')}
              >
                Analizar un mensaje
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={handleTriggerImport}
              >
                Importar historial .json
              </button>
            </div>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="history-empty-state history-empty-state--compact">
            <h3>No hay comprobaciones en esta categoría</h3>
            <p>
              Todavía no has realizado comprobaciones de{' '}
              {HISTORY_TYPE_META[activeFilter].pluralLabel.toLowerCase()}.
            </p>
            <div className="history-empty-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setActiveFilter('all')}
              >
                Ver todas ({counts.all})
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => onOpenTool?.(activeFilter)}
              >
                Ir a {HISTORY_TYPE_META[activeFilter].label.toLowerCase()}
              </button>
            </div>
          </div>
        ) : (
          <ol className="history-list" aria-label="Comprobaciones recientes">
            {filteredEntries.map((entry) => {
              const meta = HISTORY_TYPE_META[entry.type];
              const riskKey = RISK_LABELS[entry.result.risk_level]
                ? entry.result.risk_level
                : 'caution';
              const riskLabel = RISK_LABELS[riskKey];
              const signalsCount = Array.isArray(entry.result.signals)
                ? entry.result.signals.length
                : 0;

              return (
                <li key={entry.id} className="history-item">
                  <button
                    type="button"
                    className="history-item-main"
                    onClick={() => setSelectedId(entry.id)}
                  >
                    <div className="history-item-top">
                      <span
                        className={`history-type-chip history-type-chip--${meta.icon}`}
                      >
                        <ToolIcon name={meta.icon} />
                        <span>{meta.label}</span>
                      </span>

                      <span className={`risk-badge risk-badge--${riskKey}`}>
                        {riskLabel}
                      </span>

                      <time
                        className="history-timestamp"
                        dateTime={entry.createdAt}
                      >
                        {formatHistoryTimestamp(entry.createdAt)}
                      </time>
                    </div>

                    <p
                      className={`history-item-input${
                        entry.type === 'url' ? ' history-item-input--mono' : ''
                      }`}
                    >
                      {entry.inputSummary}
                    </p>

                    <p className="history-item-summary">{entry.result.summary}</p>

                    <div className="history-item-footer">
                      <span className="history-item-signals">
                        {signalsCount === 1
                          ? '1 indicador'
                          : `${signalsCount} indicadores`}
                      </span>
                      <span className="history-item-open">Ver detalle →</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="history-delete-button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    aria-label={`Eliminar comprobación de ${meta.label.toLowerCase()} del historial`}
                    title="Eliminar del historial"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="M5 7h14M9.5 7V5.25A1.25 1.25 0 0 1 10.75 4h2.5a1.25 1.25 0 0 1 1.25 1.25V7m-8 0 .75 11.5A1.75 1.75 0 0 0 9 20.25h6a1.75 1.75 0 0 0 1.75-1.75L17.5 7" />
                      <path d="M10.25 11v5.25M13.75 11v5.25" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </ToolLayout>
  );
}
