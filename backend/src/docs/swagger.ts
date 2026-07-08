import { Application } from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { APP_NAME, APP_VERSION } from '../constants';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: `${APP_NAME} API`,
      version: APP_VERSION,
      description: 'KES LMS v1.0 - Backend REST API Documentation',
      contact: {
        name: 'K.E.S. Shroff College',
        email: 'support@kesshroffcollege.edu',
      },
    },
    servers: [
      {
        url: '/api/v1',
        description: 'API Base URL',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    './src/routes/*.ts',
    './src/modules/**/*.routes.ts',
    './src/docs/*.yml',
  ],
};

const swaggerSpec = swaggerJsdoc(options);

export function setupSwagger(app: Application): void {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: `${APP_NAME} API Documentation`,
    customfavIcon: '/favicon.ico',
  }));

  app.get('/api/docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.json(swaggerSpec);
  });
}
