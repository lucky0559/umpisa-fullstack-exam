import { ApiBody, type ApiBodyOptions } from '@nestjs/swagger';
import { z, type ZodType } from 'zod';

/** Swagger body derived from the same Zod schema the pipe validates with. */
export const ApiZodBody = (schema: ZodType) =>
  ApiBody({
    schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }),
  } as ApiBodyOptions);
