import type { FastifyInstance, FastifyPluginOptions } from 'fastify';

async function routes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  fastify.get('/health', async (_req, _res) => {
    return { status: 'ok' };
  });
}

export default routes;
