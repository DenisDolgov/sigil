import { z } from 'zod';

export const CreateLinkSchema = z.object({
  originalUrl: z
    .url({
      protocol: /^https?$/,
    })
    .max(2048),
  customAlias: z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9-_]+$/)
    .optional(),
});

export const LinkResponseSchema = z.object({
  id: z.string(),
  shortCode: z.string(),
  originalUrl: z.string(),
  createdAt: z.date(),
});

export type CreateLinkDTO = z.infer<typeof CreateLinkSchema>;

export type LinkResponse = z.infer<typeof LinkResponseSchema>;
