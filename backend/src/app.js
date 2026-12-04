import express from 'express';
import cors from 'cors';
import { headers, rateLimit } from './middlewares/security.js';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

/** Builds the Express app. Kept separate from server.js so tests can import it. */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(headers);
  app.use(requestLogger);
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['X-Request-Id'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit());
  app.use('/api/auth', rateLimit({limit:60}));
  app.use('/api/predict', rateLimit({limit:30}));

  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
