import {FastifyInstance, FastifyPluginOptions} from "fastify";

async function routes(fastify: FastifyInstance, options: FastifyPluginOptions) {
    fastify.get('/health', async (req, res) => {
        return { status: 'ok' };
    });
}

export default routes;