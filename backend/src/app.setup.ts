import { HttpServer, INestApplication, UnprocessableEntityException, ValidationError, ValidationPipe } from '@nestjs/common';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';

/** `{ errors: { field: [messages] } }`, so forms can show each error next to its field. */
function validationFailed(errors: ValidationError[]): UnprocessableEntityException {
  const byField: Record<string, string[]> = {};
  const collect = (list: ValidationError[], prefix: string) => {
    for (const e of list) {
      if (e.constraints) byField[prefix + e.property] = Object.values(e.constraints);
      collect(e.children ?? [], `${prefix}${e.property}.`);
    }
  };
  collect(errors, '');
  return new UnprocessableEntityException({ statusCode: 422, message: 'Validation failed', errors: byField });
}

/** Shared by main.ts and the e2e specs so both run the same pipeline. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, exceptionFactory: validationFailed }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter(app.getHttpAdapter() as unknown as HttpServer));
  app.enableShutdownHooks();
}
