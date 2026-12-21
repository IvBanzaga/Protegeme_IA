import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let AnalysisResult;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  const module = await server.ssrLoadModule(
    '/src/components/AnalysisResult.jsx',
  );
  AnalysisResult = module.default;
});

after(async () => {
  await server?.close();
});

function render(overrides = {}) {
  const result = {
    content_type: 'message',
    summary: 'Resumen orientativo del análisis.',
    risk_level: 'caution',
    confidence: 'medium',
    signals: [],
    preventive_actions: ['Comprueba el aviso por el canal oficial.'],
    if_already_interacted: [],
    limitations: ['El análisis se basa solo en el texto proporcionado.'],
    ...overrides,
  };
  return renderToStaticMarkup(
    React.createElement(AnalysisResult, {
      result,
      onAnalyzeAnother: () => {},
      onBack: () => {},
    }),
  );
}

function countMatches(html, pattern) {
  return (html.match(pattern) || []).length;
}

function decodeHtml(html) {
  return html
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&');
}

test('renderiza varias señales como bloques independientes con evidencia y explicación', () => {
  const signals = [
    {
      name: 'Urgencia',
      evidence: 'Tu cuenta será bloqueada en 24 horas.',
      explanation: 'Presiona para que actúes sin verificar.',
    },
    {
      name: 'Enlace sospechoso',
      evidence: 'http://ejemplo-sospechoso.test/verificar?id=1&origen=sms',
      explanation: 'Pide acceder a un enlace para evitar un bloqueo.',
    },
    {
      name: 'Solicitud de credenciales',
      evidence: 'Introduce tu contraseña y tu código SMS.',
      explanation: 'Pide datos de acceso y un código de autenticación.',
    },
  ];
  const html = render({ risk_level: 'high', signals });
  const text = decodeHtml(html);

  assert.equal(countMatches(html, /class="signal-card"/g), 3);
  assert.equal(countMatches(html, /<dl class="signal-details">/g), 3);
  assert.equal(countMatches(html, /<dt>Evidencia<\/dt>/g), 3);
  assert.equal(countMatches(html, /<dt>Explicación<\/dt>/g), 3);
  for (const signal of signals) {
    assert.ok(text.includes(signal.name), `falta el nombre: ${signal.name}`);
    assert.ok(text.includes(signal.evidence), `falta la evidencia: ${signal.evidence}`);
    assert.ok(
      text.includes(signal.explanation),
      `falta la explicación: ${signal.explanation}`,
    );
  }
  assert.ok(!/>\s*-\s*</.test(html), 'no debe haber guiones vacíos aislados');
  assert.ok(!/>\s*\d+\.\s*</.test(html), 'no debe haber numeraciones aisladas');
});

test('renderiza el estado sin señales sin inventar tarjetas', () => {
  const html = render({ risk_level: 'low', signals: [] });

  assert.equal(countMatches(html, /class="signal-card"/g), 0);
  assert.ok(html.includes('No se han identificado señales concretas en el texto.'));
});

test('escapa caracteres especiales y no interpreta HTML del modelo', () => {
  const evidence =
    '<script>alert("x")</script> & pago de 50€ → http://ejemplo.test/?a=1&b=2';
  const html = render({
    signals: [
      {
        name: 'Enlace & datos',
        evidence,
        explanation: "Contiene <, >, &, \" y comillas simples '.",
      },
    ],
  });
  const text = decodeHtml(html);

  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('&amp;'));
  assert.ok(text.includes(evidence));
  assert.ok(text.includes("Contiene <, >, &, \" y comillas simples '."));
  assert.ok(html.includes('pago de 50€'));
});

test('limpia viñetas, numeraciones sueltas y marcas Markdown en nombre, evidencia y explicación', () => {
  const html = render({
    risk_level: 'critical',
    summary: '**Phishing evidente** 1.',
    signals: [
      {
        name: '1. **Amenaza de bloqueo**',
        evidence: '- <b>URGENTE</b> & "pago"\n1.',
        explanation: '```\nUsa presión para que actúes rápido.\n1.\n```',
      },
      {
        name: '2. Solicitud de datos',
        evidence: '• Pide contraseña y código\n\n2.',
        explanation: '1) Intenta obtener acceso a la cuenta.',
      },
    ],
    preventive_actions: ['- No publiques tus datos.'],
  });
  const text = decodeHtml(html);

  assert.ok(html.includes('<h4 class="signal-name">Amenaza de bloqueo</h4>'));
  assert.ok(html.includes('<h4 class="signal-name">Solicitud de datos</h4>'));
  assert.ok(html.includes('&lt;b&gt;URGENTE&lt;/b&gt; &amp; &quot;pago&quot;'));
  assert.ok(text.includes('<b>URGENTE</b> & "pago"'));
  assert.ok(text.includes('Usa presión para que actúes rápido.'));
  assert.ok(text.includes('Pide contraseña y código'));
  assert.ok(text.includes('Intenta obtener acceso a la cuenta.'));
  assert.ok(text.includes('Phishing evidente'));
  assert.ok(text.includes('No publiques tus datos.'));
  assert.ok(!html.includes('**'));
  assert.ok(!html.includes('```'));
  assert.ok(!html.includes('<b>'));
  assert.ok(!/>\s*1\.\s*</.test(html));
  assert.ok(!/>\s*2\.\s*</.test(html));
  assert.ok(!/>\s*[-•]\s*</.test(html));
});

test('muestra recomendaciones diferenciadas como elementos independientes', () => {
  const recommendations = [
    'Si has recibido el mensaje y no has interactuado: no necesitas actuar con urgencia; no respondas ni abras enlaces.',
    'Si has abierto el enlace pero no has introducido datos: cierra la página y no escribas información; no es necesario cambiar todas tus contraseñas por este hecho.',
    'Si has facilitado usuario o contraseña: cámbiala desde la web o app oficial y revisa las sesiones activas.',
    'Si has facilitado un código SMS o de autenticación: contacta inmediatamente con la entidad por su canal oficial.',
    'Si has facilitado datos bancarios: contacta urgentemente con tu banco por su teléfono oficial.',
    'Si has realizado una transferencia o pago: contacta urgentemente con tu banco para intentar detener la operación.',
    'Si has descargado un archivo: no lo abras y analízalo con el antivirus del dispositivo.',
    'Si has ejecutado o instalado un archivo: deja de utilizarlo y solicita asistencia técnica de confianza.',
    'Si has facilitado documentos o datos personales: contacta con la entidad suplantada por su canal oficial.',
  ];
  const html = render({ risk_level: 'high', if_already_interacted: recommendations });

  assert.equal(
    countMatches(html, /<li>Si has /g),
    recommendations.length,
  );
  for (const recommendation of recommendations) {
    assert.ok(html.includes(recommendation), `falta la recomendación: ${recommendation}`);
  }
  assert.ok(
    html.includes(
      'no es necesario cambiar todas tus contraseñas por este hecho',
    ),
  );
});

test('distingue visualmente los cuatro niveles de riesgo y usa encabezados accesibles', () => {
  const cases = [
    ['low', 'Riesgo bajo'],
    ['caution', 'Precaución'],
    ['high', 'Riesgo alto'],
    ['critical', 'Riesgo crítico'],
  ];
  for (const [level, label] of cases) {
    const html = render({ risk_level: level });
    assert.ok(html.includes(`result-panel result-panel--${level}`));
    assert.ok(html.includes(`risk-badge risk-badge--${level}`));
    assert.ok(html.includes(`<h2 id="result-title">${label}</h2>`));
    assert.ok(html.includes('aria-labelledby="result-title"'));
  }
  const html = render({ signals: [{ name: 'Urgencia', evidence: 'Evidencia', explanation: 'Explicación' }] });
  assert.ok(html.includes('<h3>Señales detectadas</h3>'));
  assert.ok(html.includes('<h4 class="signal-name">Urgencia</h4>'));
});
