import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import apiRouter from './server/routes.js';
import { createServer as createViteServer } from 'vite';

dotenv.config();

// Catch unhandled process exceptions and rejections to ensure 24/7 server stability
process.on('uncaughtException', (err: any) => {
  console.warn('[Process Warning - Uncaught Exception]:', err.message || err);
});

process.on('unhandledRejection', (reason: any) => {
  console.warn('[Process Warning - Unhandled Rejection]:', reason?.message || reason);
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // CORS Middleware for seamless local & container production requests
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // JSON and URL-encoded body parsers
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Health check endpoint (both /api/health and /health)
  app.get(['/api/health', '/health'], (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.json({
      status: 'ok',
      service: 'SuleimanMail Production IPT Server',
      timestamp: new Date().toISOString()
    });
  });

  // Mount API Routes strictly under /api
  app.use('/api', apiRouter);

  // Serve static uploads
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // STRICT API ROUTING GUARD: Prevent ANY /api/* request from ever falling through to SPA HTML fallback
  app.all('/api/*', (req, res) => {
    res.status(404).setHeader('Content-Type', 'application/json').json({
      error: `API route [${req.method} ${req.originalUrl}] not found on backend`,
      errorEn: `API endpoint [${req.method} ${req.originalUrl}] not found`,
      status: 404
    });
  });

  // API Error handler: Always returns valid JSON
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.originalUrl.startsWith('/api')) {
      console.error('[API Error Caught]:', err);
      res.status(err.status || 500).setHeader('Content-Type', 'application/json').json({
        error: err.message || 'Internal Server Error',
        errorEn: err.message || 'Internal Server Error',
        status: err.status || 500
      });
      return;
    }
    next(err);
  });

  // Vite middleware for development vs static build for production (SPA fallback ONLY for non-API routes)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SuleimanMail] Production server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
});

