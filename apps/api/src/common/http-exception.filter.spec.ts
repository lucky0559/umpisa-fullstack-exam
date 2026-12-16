import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { AllExceptionsFilter } from './http-exception.filter';

function host() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const h = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;
  return { h, status, json };
}

const prismaError = (code: string) => Object.assign(new Error('db'), { code, clientVersion: '7' });

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('passes HttpException status and body through', () => {
    const { h, status, json } = host();
    filter.catch(new BadRequestException({ message: 'Validation failed', errors: [] }), h);
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, message: 'Validation failed' }),
    );
  });

  it('maps Prisma P2002 to 409', () => {
    const { h, status, json } = host();
    filter.catch(prismaError('P2002'), h);
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ statusCode: 409, message: 'Already exists' });
  });

  it('maps P2025 to 404', () => {
    const { h, status, json } = host();
    filter.catch(prismaError('P2025'), h);
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({ statusCode: 404, message: 'Not found' });
  });

  it('hides internal error details', () => {
    const { h, status, json } = host();
    filter.catch(new Error('secret connection string'), h);
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({ statusCode: 500, message: 'Internal server error' });
  });
});
