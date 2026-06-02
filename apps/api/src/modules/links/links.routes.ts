import { CreateLinkSchema, LinkResponseSchema } from '@sigil/shared/links';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { linksService } from './links.service.js';

const routes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.post('/links', {
    schema: {
      body: CreateLinkSchema,
      response: {
        201: LinkResponseSchema,
        409: z.object({ error: z.string() }),
      },
    },
    handler: async (request, reply) => {
      const result = await linksService.createLink(request.body);
      return reply.code(201).send(result);
    },
  });
};

export default routes;
