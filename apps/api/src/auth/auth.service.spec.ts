import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { mockDeep } from 'jest-mock-extended';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const row = {
  id: 'u1',
  email: 'ana.reyes@pirma.ph',
  name: 'Ana Reyes',
  role: 'EMPLOYEE' as const,
  department: 'Engineering',
  passwordHash: bcrypt.hashSync('Pirma@2026', 4),
};

function setup() {
  const prisma = mockDeep<PrismaService>();
  const service = new AuthService(prisma, new JwtService({ secret: 's' }));
  return { prisma, service };
}

describe('AuthService', () => {
  it('returns user dto without passwordHash for valid credentials', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(row as never);
    const result = await service.validateCredentials('ana.reyes@pirma.ph', 'Pirma@2026');
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).toEqual({
      id: 'u1',
      email: 'ana.reyes@pirma.ph',
      name: 'Ana Reyes',
      role: 'EMPLOYEE',
      department: 'Engineering',
    });
  });

  it('normalizes email case and whitespace', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(row as never);
    await service.validateCredentials('  Ana.Reyes@Pirma.PH ', 'Pirma@2026');
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'ana.reyes@pirma.ph' } });
  });

  it('throws the same Unauthorized message for unknown email and wrong password', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValueOnce(null);
    const unknown = await service.validateCredentials('x@y.ph', 'whatever').catch((e) => e);
    prisma.user.findUnique.mockResolvedValueOnce(row as never);
    const wrong = await service.validateCredentials('ana.reyes@pirma.ph', 'nope').catch((e) => e);
    expect(unknown).toBeInstanceOf(UnauthorizedException);
    expect(wrong).toBeInstanceOf(UnauthorizedException);
    expect(unknown.message).toBe('Invalid email or password');
    expect(wrong.message).toBe(unknown.message);
  });

  it('signs a token carrying sub, role and name', () => {
    const { service } = setup();
    const token = service.signToken({
      id: 'u1',
      email: 'a@b.ph',
      name: 'Ana Reyes',
      role: 'EMPLOYEE',
      department: 'Eng',
    });
    const payload = new JwtService({ secret: 's' }).verify(token);
    expect(payload).toMatchObject({ sub: 'u1', role: 'EMPLOYEE', name: 'Ana Reyes' });
  });
});
