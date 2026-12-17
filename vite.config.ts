import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';

/**
 * Local Vite dev middleware bridging /api/* endpoints so `npm run dev`
 * works alongside `vercel dev` without hardcoding localhost URLs.
 */
function localVercelApiBridge(): Plugin {
  return {
    name: 'local-vercel-api-bridge',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!process.env[k]) {
          process.env[k] = v;
        }
      }

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url || '';
        if (!url.startsWith('/api/')) {
          return next();
        }

        const parsedUrl = new URL(url, 'http://localhost');
        const pathname = parsedUrl.pathname;

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', async () => {
          const rawBody = Buffer.concat(chunks).toString('utf8');
          let parsedBody: unknown = undefined;
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = rawBody;
            }
          }

          const query: Record<string, string> = {};
          parsedUrl.searchParams.forEach((value, key) => {
            query[key] = value;
          });

          let modulePath: string | null = null;
          if (pathname === '/api/health') {
            modulePath = path.resolve(__dirname, 'api/health.ts');
          } else if (pathname === '/api/analyze') {
            modulePath = path.resolve(__dirname, 'api/analyze.ts');
          } else if (pathname === '/api/complaints') {
            modulePath = path.resolve(__dirname, 'api/complaints.ts');
          } else if (pathname.startsWith('/api/complaints/')) {
            query.referenceNumber = decodeURIComponent(pathname.replace('/api/complaints/', ''));
            modulePath = path.resolve(__dirname, 'api/complaints/[referenceNumber].ts');
          }

          if (!modulePath) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'API route not found' }));
            return;
          }

          try {
            const mod = await server.ssrLoadModule(modulePath);
            const vercelReq = Object.assign(req, { body: parsedBody, query });
            const vercelRes = {
              status(code: number) {
                res.statusCode = code;
                return vercelRes;
              },
              json(payload: unknown) {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(payload));
                return vercelRes;
              },
              end(payload?: string) {
                res.end(payload);
                return vercelRes;
              },
              setHeader(name: string, value: string) {
                res.setHeader(name, value);
                return vercelRes;
              },
            };
            await mod.default(vercelReq, vercelRes);
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: (err as Error).message }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiBridge()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-map': ['leaflet'],
        },
      },
    },
  },
});
