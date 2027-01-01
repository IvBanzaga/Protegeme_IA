import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let historyLib;
let HistoryView;

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

const SAMPLE_RESULT = {
  content_type: 'message',
  summary: 'Posible suplantación con urgencia artificial.',
  risk_level: 'high',
  confidence: 'high',
  signals: [
    {
      name: 'Urgencia',
      evidence: 'Tu cuenta se bloqueará hoy',
      explanation: 'Busca provocar una reacción impulsiva.',
    },
  ],
  preventive_actions: ['No pulses el enlace.'],
  if_already_interacted: ['Cambia tu contraseña.'],
  limitations: ['Resultado orientativo.'],
};

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  historyLib = await server.ssrLoadModule('/src/lib/history.js');
  const viewModule = await server.ssrLoadModule('/src/components/HistoryView.jsx');
  HistoryView = viewModule.default;
});

after(async () => {
  await server?.close();
});

test('guarda comprobaciones de los 4 tipos en localStorage en orden cronológico unificado', () => {
  const storage = createMemoryStorage();

  historyLib.addHistoryEntry(
    {
      type: 'message',
      inputSummary: 'Tu paquete está retenido',
      result: SAMPLE_RESULT,
      createdAt: '2027-01-01T10:00:00.000Z',
    },
    storage,
  );
  historyLib.addHistoryEntry(
    {
      type: 'email',
      inputSummary: 'Aviso urgente · soporte@banco.example',
      result: { ...SAMPLE_RESULT, content_type: 'email', risk_level: 'caution' },
      createdAt: '2027-01-01T12:00:00.000Z',
    },
    storage,
  );
  historyLib.addHistoryEntry(
    {
      type: 'url',
      inputSummary: 'https://seguridad-banco.example/acceso',
      result: { ...SAMPLE_RESULT, content_type: 'url', risk_level: 'critical' },
      createdAt: '2027-01-01T11:00:00.000Z',
    },
    storage,
  );
  historyLib.addHistoryEntry(
    {
      type: 'image',
      inputSummary: 'captura.png (120 KB)',
      result: { ...SAMPLE_RESULT, content_type: 'image', risk_level: 'low' },
      createdAt: '2027-01-01T13:00:00.000Z',
    },
    storage,
  );

  const loaded = historyLib.loadHistory(storage);
  assert.equal(loaded.length, 4);
  assert.deepEqual(
    loaded.map((entry) => entry.type),
    ['image', 'email', 'url', 'message'],
  );

  const counts = historyLib.countHistoryByType(loaded);
  assert.deepEqual(counts, {
    all: 4,
    message: 1,
    email: 1,
    url: 1,
    image: 1,
  });

  assert.equal(historyLib.filterHistoryByType(loaded, 'all').length, 4);
  assert.equal(historyLib.filterHistoryByType(loaded, 'url').length, 1);
  assert.equal(
    historyLib.filterHistoryByType(loaded, 'url')[0].inputSummary,
    'https://seguridad-banco.example/acceso',
  );
});

test('elimina una entrada individual y vacía el historial correctamente', () => {
  const storage = createMemoryStorage();
  const afterFirst = historyLib.addHistoryEntry(
    {
      type: 'message',
      inputSummary: 'Primer mensaje',
      result: SAMPLE_RESULT,
      createdAt: '2027-01-01T10:00:00.000Z',
    },
    storage,
  );
  const afterSecond = historyLib.addHistoryEntry(
    {
      type: 'url',
      inputSummary: 'https://example.com',
      result: { ...SAMPLE_RESULT, content_type: 'url' },
      createdAt: '2027-01-01T11:00:00.000Z',
    },
    storage,
  );

  const remaining = historyLib.removeHistoryEntry(afterFirst[0].id, storage);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, afterSecond[0].id);

  const cleared = historyLib.clearHistory(storage);
  assert.deepEqual(cleared, []);
  assert.deepEqual(historyLib.loadHistory(storage), []);
});

test('tolera datos corruptos en localStorage y respeta el límite máximo de entradas', () => {
  const storage = createMemoryStorage();
  storage.setItem(historyLib.HISTORY_STORAGE_KEY, '{json-invalido');
  assert.deepEqual(historyLib.loadHistory(storage), []);

  for (let index = 0; index < historyLib.MAX_HISTORY_ITEMS + 5; index += 1) {
    historyLib.addHistoryEntry(
      {
        type: 'message',
        inputSummary: `Mensaje ${index}`,
        result: SAMPLE_RESULT,
        createdAt: new Date(Date.UTC(2027, 0, 1, 0, index)).toISOString(),
      },
      storage,
    );
  }
  const loaded = historyLib.loadHistory(storage);
  assert.equal(loaded.length, historyLib.MAX_HISTORY_ITEMS);
  assert.equal(
    loaded[0].inputSummary,
    `Mensaje ${historyLib.MAX_HISTORY_ITEMS + 4}`,
  );
});

test('HistoryView muestra aviso de guardado exclusivo local, filtros por tipo y entradas cronológicas', () => {
  const entries = [
    {
      id: 'entry-1',
      type: 'url',
      createdAt: '2027-01-01T14:00:00.000Z',
      inputSummary: 'https://aviso-falso.example/login',
      result: { ...SAMPLE_RESULT, content_type: 'url', risk_level: 'critical' },
    },
    {
      id: 'entry-2',
      type: 'message',
      createdAt: '2027-01-01T13:00:00.000Z',
      inputSummary: 'Confirma tu clave ahora mismo',
      result: SAMPLE_RESULT,
    },
  ];

  const html = renderToStaticMarkup(
    React.createElement(HistoryView, {
      entries,
      onRemoveEntry: () => {},
      onClearHistory: () => {},
      onOpenTool: () => {},
      onBack: () => {},
    }),
  );

  assert.ok(html.includes('Historial de comprobaciones'));
  assert.ok(html.includes('únicamente en este navegador'));
  assert.ok(html.includes('no se sincroniza con otros dispositivos'));
  for (const label of ['Todos', 'Mensajes', 'Correos', 'Enlaces', 'Capturas']) {
    assert.ok(html.includes(label), `falta el filtro ${label}`);
  }
  assert.ok(html.includes('https://aviso-falso.example/login'));
  assert.ok(html.includes('Confirma tu clave ahora mismo'));
  assert.ok(html.includes('Riesgo crítico'));
  assert.ok(html.includes('Riesgo alto'));
  assert.ok(html.includes('Exportar JSON'));
  assert.ok(html.includes('Importar JSON'));
});

test('exporta e importa el historial en formato JSON sin duplicados', () => {
  const sourceStorage = createMemoryStorage();
  historyLib.addHistoryEntry(
    {
      type: 'message',
      inputSummary: 'Tu cuenta será suspendida',
      result: SAMPLE_RESULT,
      createdAt: '2027-01-01T10:00:00.000Z',
    },
    sourceStorage,
  );
  historyLib.addHistoryEntry(
    {
      type: 'url',
      inputSummary: 'https://banco-falso.example/acceso',
      result: { ...SAMPLE_RESULT, content_type: 'url', risk_level: 'critical' },
      createdAt: '2027-01-01T11:00:00.000Z',
    },
    sourceStorage,
  );

  const exportedJson = historyLib.serializeHistoryExport(
    historyLib.loadHistory(sourceStorage),
    '2027-01-01T12:00:00.000Z',
  );
  const parsedExport = JSON.parse(exportedJson);
  assert.equal(parsedExport.app, 'ProtegeMe AI');
  assert.equal(parsedExport.version, historyLib.HISTORY_EXPORT_VERSION);
  assert.equal(parsedExport.entries.length, 2);

  // Importación en un navegador vacío
  const targetStorage = createMemoryStorage();
  const firstImport = historyLib.importHistoryFromJson(exportedJson, targetStorage);
  assert.equal(firstImport.ok, true);
  assert.equal(firstImport.addedCount, 2);
  assert.equal(firstImport.duplicateCount, 0);
  assert.equal(firstImport.ignoredCount, 0);
  assert.equal(historyLib.loadHistory(targetStorage).length, 2);

  // Reimportar el mismo archivo no debe crear duplicados
  const secondImport = historyLib.importHistoryFromJson(exportedJson, targetStorage);
  assert.equal(secondImport.ok, true);
  assert.equal(secondImport.addedCount, 0);
  assert.equal(secondImport.duplicateCount, 2);
  assert.equal(historyLib.loadHistory(targetStorage).length, 2);

  // También admite un array JSON directo y descarta entradas inválidas
  const arrayPayload = JSON.stringify([
    {
      type: 'image',
      createdAt: '2027-01-01T13:00:00.000Z',
      inputSummary: 'captura-aviso.png (95 KB)',
      result: { ...SAMPLE_RESULT, content_type: 'image', risk_level: 'caution' },
    },
    { type: 'invalid', createdAt: 'no-es-fecha', result: null },
  ]);
  const arrayImport = historyLib.importHistoryFromJson(arrayPayload, targetStorage);
  assert.equal(arrayImport.ok, true);
  assert.equal(arrayImport.addedCount, 1);
  assert.equal(arrayImport.ignoredCount, 1);
  assert.equal(historyLib.loadHistory(targetStorage).length, 3);
  assert.equal(historyLib.loadHistory(targetStorage)[0].type, 'image');
});

test('rechaza archivos JSON inválidos o vacíos al importar sin alterar el historial actual', () => {
  const storage = createMemoryStorage();
  historyLib.addHistoryEntry(
    {
      type: 'email',
      inputSummary: 'Factura pendiente',
      result: { ...SAMPLE_RESULT, content_type: 'email' },
      createdAt: '2027-01-01T09:00:00.000Z',
    },
    storage,
  );

  for (const badInput of ['', '   ', '{malformed', '{"entries":[]}', '{"foo":1}']) {
    const outcome = historyLib.importHistoryFromJson(badInput, storage);
    assert.equal(outcome.ok, false);
    assert.equal(typeof outcome.error, 'string');
  }

  assert.equal(historyLib.loadHistory(storage).length, 1);
});
