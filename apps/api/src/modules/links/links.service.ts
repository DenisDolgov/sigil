import type { CreateLinkDTO } from '@sigil/shared';
import { customAlphabet } from 'nanoid';
import { env } from '../../config/config.js';
import type { Link, Prisma } from '../../generated/prisma/client.js';
import { PrismaClientKnownRequestError } from '../../generated/prisma/internal/prismaNamespace.js';
import { AppError } from '../../lib/errors.js';
import { linksRepository } from './links.repository.js';

const nolookalikes = '346789ABCDEFGHJKLMNPQRTWXYZabcdefghijkmnpqrtwxyz';
const generateCode = customAlphabet(nolookalikes, 8);

class LinksService {
  private validateUrl(url: string) {
    if (url.startsWith(env.BASE_URL)) {
      throw new AppError('Cannot shorten URLs from this domain', 400);
    }
  }

  private async createWithRetry(
    data: Prisma.LinkCreateInput,
    isCustomAlias: boolean,
    attempts = 3,
  ): Promise<Link> {
    try {
      return await linksRepository.create(data);
    } catch (error: unknown) {
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
        if (isCustomAlias) {
          throw new AppError('Custom alias already exists', 409);
        }
        if (attempts > 1) {
          return this.createWithRetry({ ...data, shortCode: generateCode() }, false, attempts - 1);
        }
      }
      throw error;
    }
  }

  async createLink(data: CreateLinkDTO): Promise<Link> {
    this.validateUrl(data.originalUrl);

    const prismaData: Prisma.LinkCreateInput = {
      originalUrl: data.originalUrl,
      shortCode: data.customAlias ?? generateCode(),
    };

    return this.createWithRetry(prismaData, !!data.customAlias);
  }
}

export const linksService = new LinksService();
