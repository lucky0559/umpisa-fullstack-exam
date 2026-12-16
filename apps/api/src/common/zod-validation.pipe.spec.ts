import { BadRequestException } from '@nestjs/common';
import { paginationQuerySchema } from '@pirma/shared';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(paginationQuerySchema);

  it('returns parsed value with defaults applied', () => {
    expect(pipe.transform({})).toEqual({ page: 1, pageSize: 10 });
  });

  it('throws BadRequestException with errors[].path', () => {
    try {
      pipe.transform({ pageSize: '500' });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(BadRequestException);
      const body = (e as BadRequestException).getResponse() as {
        message: string;
        errors: { path: string }[];
      };
      expect(body.message).toBe('Validation failed');
      expect(body.errors[0].path).toBe('pageSize');
    }
  });
});
