import type { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { z } from 'zod';
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientValidationError,
} from '../generated/prisma/internal/prismaNamespace.js';
import { AppError } from '../lib/errors.js';

export const errorHandler = async (fastify: FastifyInstance, _options: FastifyPluginOptions) => {
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        statusCode: error.statusCode,
        error: 'Application Error',
        message: error.message,
      });
    }

    if (error instanceof z.ZodError) {
      return reply.status(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        details: error.issues,
      });
    }

    if (error instanceof PrismaClientKnownRequestError) {
      switch (error.code) {
        case 'P2002':
          return reply.status(409).send({
            statusCode: 409,
            error: 'Conflict',
            message: `Unique constraint failed on field: ${error.meta?.target || 'unknown'}`,
          });
        case 'P2025':
          return reply.status(404).send({
            statusCode: 404,
            error: 'Not Found',
            message: 'The requested record was not found.',
          });
        default:
          return reply.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: `Database error code ${error.code}`,
          });
      }
    }

    if (error instanceof PrismaClientValidationError) {
      return reply.status(422).send({
        statusCode: 422,
        error: 'Unprocessable Entity',
        message: 'Invalid data format provided to the database.',
      });
    }

    if (
      error instanceof PrismaClientInitializationError ||
      error instanceof PrismaClientRustPanicError
    ) {
      request.log.error(error);
      return reply.status(500).send({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Database connection failed.',
      });
    }

    request.log.error(error);
    return reply.status(500).send({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'An unexpected error occurred.',
    });
  });
};
