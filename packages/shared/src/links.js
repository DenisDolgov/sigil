Object.defineProperty(exports, '__esModule', { value: true });
exports.CreateLinkSchema = void 0;
const zod_1 = require('zod');
exports.CreateLinkSchema = zod_1.z.object({
  originalUrl: zod_1.z
    .url({
      protocol: /^https?$/,
    })
    .max(2048),
  customAlias: zod_1.z
    .string()
    .min(3)
    .max(20)
    .regex(/^[a-zA-Z0-9-_]+$/)
    .optional(),
});
//# sourceMappingURL=links.js.map
