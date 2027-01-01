import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let App;
let MessageAnalyzer;
let EmailAnalyzer;
let UrlAnalyzer;
let ImageAnalyzer;
let AnalysisResult;
let analysis;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  const loadDefault = async (path) => {
    const module = await server.ssrLoadModule(path);
    return module.default;
  };
  [
    App,
    MessageAnalyzer,
    EmailAnalyzer,
    UrlAnalyzer,
    ImageAnalyzer,
    AnalysisResult,
  ] = await Promise.all([
    loadDefault('/src/App.jsx'),
    loadDefault('/src/components/MessageAnalyzer.jsx'),
    loadDefault('/src/components/EmailAnalyzer.jsx'),
    loadDefault('/src/components/UrlAnalyzer.jsx'),
    loadDefault('/src/components/ImageAnalyzer.jsx'),
    loadDefault('/src/components/AnalysisResult.jsx'),
  ]);
  analysis = await server.ssrLoadModule('/src/lib/analysis.js');
});

after(async () => {
  await server?.close();
});

const VALID_RESULT = {
  content_type: 'email',
  summary: 'Resumen orientativo del análisis.',
  risk_level: 'low',
  confidence: 'medium',
  signals: [],
  preventive_actions: ['Verifica el aviso por el canal oficial.'],
  if_already_interacted: [],
  limitations: ['El análisis es orientativo.'],
};

function countMatches(value, pattern) {
  return (value.match(pattern) || []).length;
}

test('el panel muestra las cuatro tarjetas como disponibles', () => {
  const html = renderToStaticMarkup(React.createElement(App));
  assert.equal(countMatches(html, /option-tag--available/g), 4);
  assert.ok(!html.includes('Próximamente'));
  assert.ok(!/disabled=""/.test(html));
  for (const title of [
    'Analizar un mensaje',
    'Analizar un correo electrónico',
    'Comprobar un enlace',
    'Analizar una captura de pantalla',
  ]) {
    assert.ok(html.includes(title), `falta la tarjeta: ${title}`);
  }
  assert.ok(html.includes('Todas las herramientas están disponibles'));
  assert.ok(html.includes('Historial'));
  assert.ok(html.includes('exclusivamente en este navegador'));
});

test('EmailAnalyzer muestra los campos, avisos de alcance y privacidad', () => {
  const html = renderToStaticMarkup(
    React.createElement(EmailAnalyzer, { onBack: () => {} }),
  );
  for (const id of [
    'email-sender-name',
    'email-sender-address',
    'email-subject',
    'email-body',
    'email-links',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `falta el campo ${id}`);
  }
  assert.ok(html.includes('SPF, DKIM o DMARC'));
  assert.ok(html.includes('no se guarda en ningún servidor'));
  assert.ok(html.includes('exclusivamente en este navegador'));
  assert.ok(html.includes('Ninguno se abre ni se visita'));
  assert.ok(html.includes('Analizar correo'));
});

test('UrlAnalyzer muestra el campo y advierte de que no se visita la URL', () => {
  const html = renderToStaticMarkup(
    React.createElement(UrlAnalyzer, { onBack: () => {} }),
  );
  assert.ok(html.includes('id="url-input"'));
  assert.ok(html.includes('nunca se abre ni se visita'));
  assert.ok(html.includes('no se consulta su reputación'));
  assert.ok(html.includes('acortadores'));
  assert.ok(html.includes('Comprobar enlace'));
});

test('ImageAnalyzer restringe formatos y avisa del OCR y del límite de tamaño', () => {
  const html = renderToStaticMarkup(
    React.createElement(ImageAnalyzer, { onBack: () => {} }),
  );
  assert.ok(html.includes('id="image-file"'));
  assert.ok(html.includes('accept="image/png,image/jpeg,image/webp"'));
  assert.ok(html.includes('PNG, JPEG o WebP'));
  assert.ok(html.includes('2 MB'));
  assert.ok(html.includes('OCR'));
  assert.ok(html.includes('no se guarda'));
  assert.ok(html.includes('historial local de este navegador'));
  assert.ok(html.includes('Analizar captura'));
});

test('el analizador de mensajes mantiene su formulario tras la integración', () => {
  const html = renderToStaticMarkup(
    React.createElement(MessageAnalyzer, { onBack: () => {} }),
  );
  assert.ok(html.includes('id="message-text"'));
  assert.match(html, /maxlength="5000"/i);
  assert.ok(html.includes('Analizar mensaje'));
  assert.ok(html.includes('no se guarda en ningún servidor'));
  assert.ok(html.includes('exclusivamente en este navegador'));
});

test('AnalysisResult permite personalizar el texto de analizar otro elemento', () => {
  const html = renderToStaticMarkup(
    React.createElement(AnalysisResult, {
      result: VALID_RESULT,
      onAnalyzeAnother: () => {},
      onBack: () => {},
      analyzeAnotherLabel: 'Analizar otro correo',
    }),
  );
  assert.ok(html.includes('Analizar otro correo'));
  assert.ok(!html.includes('Analizar otro mensaje'));

  const defaultHtml = renderToStaticMarkup(
    React.createElement(AnalysisResult, {
      result: VALID_RESULT,
      onAnalyzeAnother: () => {},
      onBack: () => {},
    }),
  );
  assert.ok(defaultHtml.includes('Analizar otro mensaje'));
});

test('validateEmailForm acepta un correo válido y rechaza entradas incorrectas', () => {
  assert.equal(
    analysis.validateEmailForm({
      senderName: 'Banco Seguro',
      senderAddress: 'soporte@banco-seguro.example',
      subject: 'Aviso',
      body: 'Confirma tus datos.',
      links: 'http://banco-seguro.example/verificar',
    }),
    null,
  );
  assert.match(analysis.validateEmailForm({ body: '   ' }), /cuerpo del correo/);
  assert.match(
    analysis.validateEmailForm({ body: 'Hola', senderAddress: 'sin-arroba.example' }),
    /formato válido/,
  );
  assert.match(
    analysis.validateEmailForm({ body: 'Hola', senderAddress: 'a..b@ejemplo.example' }),
    /formato válido/,
  );
  assert.match(
    analysis.validateEmailForm({
      body: 'Hola',
      senderAddress: `${'a'.repeat(65)}@ejemplo.example`,
    }),
    /formato válido/,
  );
  assert.match(
    analysis.validateEmailForm({ body: 'a'.repeat(8001) }),
    /8000 caracteres/,
  );
  assert.match(
    analysis.validateEmailForm({ body: 'Hola', subject: 'a'.repeat(501) }),
    /500 caracteres/,
  );
  assert.match(
    analysis.validateEmailForm({ body: 'Hola', links: 'a'.repeat(2001) }),
    /2000 caracteres/,
  );
});

test('validateUrlInput acepta http/https y rechaza URLs malformadas', () => {
  assert.equal(analysis.validateUrlInput('https://www.bbva.es/particulares'), null);
  assert.equal(analysis.validateUrlInput('  http://example.com/a?b=1  '), null);

  const invalid = [
    '',
    '   ',
    'example.com',
    'ftp://example.com/archivo',
    'javascript:alert(1)',
    'https://example.com/con espacio',
    'https://example.com\\@evil.example',
    'https://example.com/\u0000',
    'https://example.com/\u200b',
    `https://example.com/${'a'.repeat(2050)}`,
    'https://example.com:99999/',
  ];
  for (const value of invalid) {
    assert.equal(typeof analysis.validateUrlInput(value), 'string', `debe rechazar: ${value}`);
  }
});

test('validateImageFile comprueba tipo, tamaño y presencia', () => {
  assert.equal(
    analysis.validateImageFile({ name: 'captura.png', type: 'image/png', size: 1200 }),
    null,
  );
  assert.equal(
    analysis.validateImageFile({ name: 'captura.jpg', type: '', size: 1200 }),
    null,
  );
  assert.match(
    analysis.validateImageFile({ name: 'animacion.gif', type: 'image/gif', size: 1200 }),
    /Formato no compatible/,
  );
  assert.match(
    analysis.validateImageFile({ name: 'captura.png', type: 'image/png', size: 2_000_001 }),
    /2 MB/,
  );
  assert.match(
    analysis.validateImageFile({ name: 'captura.png', type: 'image/png', size: 0 }),
    /vacía/,
  );
  assert.match(analysis.validateImageFile(null), /Selecciona una imagen/);
});

test('analyzeEmail envía el correo como JSON al endpoint correcto', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => VALID_RESULT };
  };
  const payload = {
    sender_address: 'soporte@ejemplo.example',
    subject: 'Aviso',
    body: 'Confirma tus datos.',
  };
  const outcome = await analysis.analyzeEmail(payload, { fetchImpl });

  assert.deepEqual(outcome, { result: VALID_RESULT });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/analyze/email');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(calls[0].init.body), payload);
});

test('analyzeUrl envía solo la URL y nunca realiza peticiones al destino', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ ...VALID_RESULT, content_type: 'url' }) };
  };
  const url = 'https://example.com/aviso?token=abc';
  const outcome = await analysis.analyzeUrl(url, { fetchImpl });

  assert.equal(outcome.result.content_type, 'url');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/analyze/url');
  assert.deepEqual(JSON.parse(calls[0].init.body), { url });
});

test('analyzeImage envía multipart al endpoint de imagen sin fijar Content-Type', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: true,
      status: 200,
      json: async () => ({ ...VALID_RESULT, content_type: 'image' }),
    };
  };
  const file = new File([new Uint8Array([137, 80, 78, 71])], 'captura.png', {
    type: 'image/png',
  });
  const outcome = await analysis.analyzeImage(file, { fetchImpl });

  assert.equal(outcome.result.content_type, 'image');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/analyze/image');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.headers, undefined);
  assert.ok(calls[0].init.body instanceof FormData);
  assert.equal(calls[0].init.body.get('image').name, 'captura.png');
});

test('el cliente traduce errores HTTP, respuestas inválidas y fallos de red', async () => {
  const errorResponse = (status) => async () => ({
    ok: false,
    status,
    json: async () => ({ detail: 'error interno' }),
  });

  const tooLarge = await analysis.analyzeImage(new File(['x'], 'a.png', { type: 'image/png' }), {
    fetchImpl: errorResponse(413),
    errorOverrides: { 413: 'Imagen demasiado grande.' },
  });
  assert.equal(tooLarge.error, 'Imagen demasiado grande.');

  const unsupported = await analysis.analyzeImage(new File(['x'], 'a.gif', { type: 'image/gif' }), {
    fetchImpl: errorResponse(415),
    errorOverrides: { 415: 'Formato no compatible.' },
  });
  assert.equal(unsupported.error, 'Formato no compatible.');

  const limited = await analysis.analyzeUrl('https://example.com', {
    fetchImpl: errorResponse(429),
  });
  assert.match(limited.error, /demasiadas solicitudes/);

  const invalidShape = await analysis.analyzeEmail(
    { body: 'Hola' },
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ summary: 'Sin campos obligatorios' }),
      }),
    },
  );
  assert.equal(invalidShape.error, analysis.INVALID_RESULT_MESSAGE);

  const invalidJson = await analysis.analyzeEmail(
    { body: 'Hola' },
    {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('no es json');
        },
      }),
    },
  );
  assert.equal(invalidJson.error, analysis.INVALID_RESULT_MESSAGE);

  const network = await analysis.analyzeEmail(
    { body: 'Hola' },
    {
      fetchImpl: async () => {
        throw new Error('sin conexión');
      },
    },
  );
  assert.equal(network.error, analysis.CONNECTION_ERROR_MESSAGE);
});
