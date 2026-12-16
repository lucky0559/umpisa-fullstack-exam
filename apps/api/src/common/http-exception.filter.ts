import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiErrorBody } from '@pirma/shared';

// Duck-typed so tests and the filter don't depend on the generated Prisma client.
function prismaCode(e: unknown): string | undefined {
  if (typeof e === 'object' && e !== null && 'code' in e && 'clientVersion' in e) {
    return String((e as { code: unknown }).code);
  }
  return undefined;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const send = (body: ApiErrorBody): void => {
      res.status(body.statusCode).json(body);
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const obj = typeof raw === 'string' ? { message: raw } : (raw as Record<string, unknown>);
      const message = Array.isArray(obj.message) ? obj.message.join(', ') : obj.message;
      send({
        statusCode: status,
        message: typeof message === 'string' ? message : exception.message,
        ...(Array.isArray(obj.errors) ? { errors: obj.errors as ApiErrorBody['errors'] } : {}),
      });
      return;
    }

    const code = prismaCode(exception);
    if (code === 'P2002') return send({ statusCode: 409, message: 'Already exists' });
    if (code === 'P2025') return send({ statusCode: 404, message: 'Not found' });

    this.logger.error(
      exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
    );
    send({ statusCode: 500, message: 'Internal server error' });
  }
}
