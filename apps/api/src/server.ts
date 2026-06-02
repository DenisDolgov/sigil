import fastifySensible from '@fastify/sensible';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { env } from './config/config.js';
import healthRoutes from './modules/health/health.routes.js';
import linksRoutes from './modules/links/links.routes.js';
import { errorHandler } from './plugins/errorHandler.js';

const envToLogger = {
  development: {
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    },
  },
  production: {
    level: 'info',
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'req.remoteAddress'],
      censor: '⛔ HIDDEN ⛔',
    },
  },
  test: false,
};

export function buildApp() {
  const fastify = Fastify({
    logger: envToLogger[env.NODE_ENV],
  }).withTypeProvider<ZodTypeProvider>();

  // zod schema validation
  fastify.setValidatorCompiler(validatorCompiler);
  fastify.setSerializerCompiler(serializerCompiler);

  // ecosystem plugins
  // http errors plugin
  fastify.register(fastifySensible, {
    sharedSchemaId: 'HttpError',
  });

  // custom plugins
  fastify.register(errorHandler);

  // routes
  fastify.register(healthRoutes);
  fastify.register(linksRoutes);

  return fastify;
}
