import { ArgumentsHost, Catch, ConflictException, HttpException, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const KNOWN: Record<string, () => HttpException> = {
  P2002: () => new ConflictException('That value is already in use'),
  P2003: () => new ConflictException('This record is used by other records'),
  P2025: () => new NotFoundException('Not found'),
};

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    super.catch(KNOWN[error.code]?.() ?? error, host);
  }
}
