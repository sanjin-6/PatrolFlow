import express from 'express';
import type { Pool } from 'pg';
import { createReportRouter } from './reportRouter';

export function createApp(pool: Pool) {
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api', createReportRouter(pool));
  app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found' }));
  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error instanceof SyntaxError && 'body' in error) {
      response.status(400).json({ error: 'Invalid JSON body' });
      return;
    }
    if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.too.large') {
      response.status(413).json({ error: 'Request body is too large' });
      return;
    }
    console.error('Unhandled API request error', error);
    response.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
