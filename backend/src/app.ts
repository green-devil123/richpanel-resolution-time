import cors from 'cors';
import express, { type Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { apiRouter } from './routes';

export function createApp(): Application {
  const app = express();

  app.use(cors({ origin: config.frontendUrl }));
  app.use(express.json());
  app.use(requestLogger);

  // Interactive API docs: browsable UI at /api-docs, raw OpenAPI JSON at /api-docs.json
  // (e.g. for importing into Postman/Insomnia).
  app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Richpanel API Docs' }));

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
