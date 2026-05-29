import Fastify from 'fastify';
import linksRoutes from "./modules/links/links.routes.js";
import healthRoutes from "./modules/health/health.routes.js";
import dbConnector from "./plugins/dbConnector.js";
import {serializerCompiler, validatorCompiler, ZodTypeProvider} from "fastify-type-provider-zod";
import fastifySensible from "@fastify/sensible";
import { env } from "./config/config.js";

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
    production: true,
    test: false,
}

export function buildApp() {
    const fastify = Fastify({
        logger: envToLogger[env.NODE_ENV],
    });

    // zod schema validation
    fastify.withTypeProvider<ZodTypeProvider>();
    fastify.setValidatorCompiler(validatorCompiler);
    fastify.setSerializerCompiler(serializerCompiler);

    // ecosystem plugins
    // postgres
    fastify.register(dbConnector);
    // http errors plugin
    fastify.register(fastifySensible, {
        sharedSchemaId: 'HttpError',
    });

    // custom plugins

    // routes
    fastify.register(healthRoutes);
    fastify.register(linksRoutes);

    return fastify;
}