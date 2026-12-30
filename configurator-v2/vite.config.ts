import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import commonjs from 'vite-plugin-commonjs';

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Локально картинки лежат в ../download (или ./download, если папка скопирована внутрь).
const serveRootDownload = (): Plugin => {
  const localDir = path.resolve(__dirname, 'download');
  const parentDir = path.resolve(__dirname, '..', 'download');

  const resolveDownloadDir = () => (fs.existsSync(localDir) ? localDir : parentDir);

  const handler = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url?.startsWith('/download/')) return next();
    const downloadDir = resolveDownloadDir();
    const relPath = decodeURIComponent(req.url.split('?')[0].slice('/download/'.length));
    const filePath = path.resolve(downloadDir, relPath);
    if (!filePath.startsWith(downloadDir + path.sep)) {
      res.statusCode = 403;
      res.end();
      return;
    }
    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.statusCode = 404;
        res.end();
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
      res.setHeader('Content-Length', stat.size);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath).pipe(res);
    });
  };

  return {
    name: 'serve-root-download',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
};

export default defineConfig(() => {
  return {
    base: '/configurator/',
    server: {
      port: 3001,
      host: '0.0.0.0',
    },
    plugins: [
      serveRootDownload(),
      react(),
      tailwindcss(),
      commonjs(),
      nodePolyfills({
        include: ['buffer', 'stream', 'zlib', 'util'],
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: ['@react-pdf/renderer'],
    },
    build: {
      outDir: 'dist',
      assetsDir: '',
      assetsInlineLimit: 10240,
      commonjsOptions: {
        transformMixedEsModules: true,
      },
      rollupOptions: {
        output: {
          entryFileNames: 'configurator.js',
          chunkFileNames: 'chunks/[name].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name && assetInfo.name.endsWith('.css')) {
              return 'configurator.css';
            }
            return '[name].[ext]';
          },
        },
      },
    },
  };
});
