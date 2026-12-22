/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './api/index.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const portArgIndex = process.argv.indexOf('--port');
const portFromArgs = portArgIndex !== -1 ? Number(process.argv[portArgIndex + 1]) : null;
const PORT = portFromArgs || (process.env.PORT && process.env.PORT !== '8080' ? Number(process.env.PORT) : 3000);

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Server] Modo desarrollo con Vite middleware montado (HMR deshabilitado).');
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    console.log('[Server] Modo producción sirviendo archivos estáticos desde dist.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Servidor escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
