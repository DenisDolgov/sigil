import {FastifyInstance, FastifyPluginOptions} from "fastify";
import fastifyPostgres from "@fastify/postgres";
import { env } from "../config/config.js";

async function dbConnector(fastify: FastifyInstance, options: FastifyPluginOptions) {
    fastify.register(fastifyPostgres, {
        connectionString: env.DATABASE_URL,
    });
}

export default dbConnector;