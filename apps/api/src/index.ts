import {buildApp} from "./server.js";
import { env } from "./config/config.js";

async function start() {
    const fastify = buildApp();

    try {
        await fastify.listen({ port: env.PORT });
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
}

void start();