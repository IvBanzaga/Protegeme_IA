import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const FRONTEND_DIR = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(FRONTEND_DIR, 'public');

let server;
let PWAInstallButton;
let OfflineIndicator;

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.subarray(0, 8).equals(pngSig), `${filePath} debe ser un PNG válido`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  const [installMod, offlineMod] = await Promise.all([
    server.ssrLoadModule('/src/components/PWAInstallButton.jsx'),
    server.ssrLoadModule('/src/components/OfflineIndicator.jsx'),
  ]);
  PWAInstallButton = installMod.default;
  OfflineIndicator = offlineMod.default;
});

after(async () => {
  await server?.close();
});

test('los iconos PWA PNG y SVG existen con las resoluciones requeridas', () => {
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, 'icon.svg')));
  assert.deepEqual(readPngDimensions(path.join(PUBLIC_DIR, 'pwa-192x192.png')), {
    width: 192,
    height: 192,
  });
  assert.deepEqual(readPngDimensions(path.join(PUBLIC_DIR, 'pwa-512x512.png')), {
    width: 512,
    height: 512,
  });
  assert.deepEqual(
    readPngDimensions(path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png')),
    { width: 512, height: 512 },
  );
  assert.deepEqual(
    readPngDimensions(path.join(PUBLIC_DIR, 'apple-touch-icon.png')),
    { width: 180, height: 180 },
  );
});

test('index.html incluye etiquetas PWA y cumplimiento iOS Safari', () => {
  const html = fs.readFileSync(path.join(FRONTEND_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(html.includes('name="theme-color"'));
  assert.ok(html.includes('name="mobile-web-app-capable"'));
  assert.ok(html.includes('name="apple-mobile-web-app-capable"'));
  assert.ok(html.includes('name="apple-mobile-web-app-title"'));
  assert.ok(html.includes('rel="apple-touch-icon" href="/apple-touch-icon.png"'));
  assert.ok(html.includes('rel="icon" type="image/svg+xml" href="/icon.svg"'));
});

test('PWAInstallButton se muestra en escritorio y se oculta en móvil o standalone', () => {
  const installableDesktopHtml = renderToStaticMarkup(
    React.createElement(PWAInstallButton, {
      installState: {
        isInstallable: true,
        isInstalled: false,
        isIOS: false,
        isMobile: false,
        install: async () => true,
      },
    }),
  );
  assert.ok(installableDesktopHtml.includes('Instalar app'));

  const mobileChromiumHtml = renderToStaticMarkup(
    React.createElement(PWAInstallButton, {
      installState: {
        isInstallable: true,
        isInstalled: false,
        isIOS: false,
        isMobile: true,
        install: async () => true,
      },
    }),
  );
  assert.equal(mobileChromiumHtml, '');

  const mobileIosHtml = renderToStaticMarkup(
    React.createElement(PWAInstallButton, {
      installState: {
        isInstallable: false,
        isInstalled: false,
        isIOS: true,
        isMobile: true,
        install: async () => false,
      },
    }),
  );
  assert.equal(mobileIosHtml, '');

  const installedHtml = renderToStaticMarkup(
    React.createElement(PWAInstallButton, {
      installState: {
        isInstallable: true,
        isInstalled: true,
        isIOS: false,
        isMobile: false,
        install: async () => true,
      },
    }),
  );
  assert.equal(installedHtml, '');
});

test('OfflineIndicator muestra el aviso solo cuando no hay conexión', () => {
  const onlineHtml = renderToStaticMarkup(
    React.createElement(OfflineIndicator, { isOnlineOverride: true }),
  );
  assert.equal(onlineHtml, '');

  const offlineHtml = renderToStaticMarkup(
    React.createElement(OfflineIndicator, { isOnlineOverride: false }),
  );
  assert.ok(offlineHtml.includes('Sin conexión'));
  assert.ok(offlineHtml.includes('historial local'));
});
