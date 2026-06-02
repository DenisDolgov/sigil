import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

class LinksRepository {
  async create(data: Prisma.LinkCreateInput) {
    return prisma.link.create({ data });
  }

  async findByShortCode(shortCode: string) {
    return prisma.link.findUnique({
      where: {
        shortCode,
      },
    });
  }

  async findByUserId(userId: string) {
    return prisma.link.findMany({
      where: {
        userId,
      },
    });
  }
}

export const linksRepository = new LinksRepository();
