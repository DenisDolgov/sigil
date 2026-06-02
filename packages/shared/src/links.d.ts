import { z } from 'zod';
export declare const CreateLinkSchema: z.ZodObject<
  {
    originalUrl: z.ZodURL;
    customAlias: z.ZodOptional<z.ZodString>;
  },
  z.core.$strip
>;
export type CreateLinkDTO = z.infer<typeof CreateLinkSchema>;
