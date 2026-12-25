import { INestApplication, UnprocessableEntityException, ValidationError, ValidationPipe } from '@nestjs/common';

/** `{ errors: { field: [messages] } }`, so forms can show each error next to its field. */
function validationFailed(errors: ValidationError[]): UnprocessableEntityException {
  const byField = Object.fromEntries(errors.map((e) => [e.property, Object.values(e.constraints ?? {})]));
  return new UnprocessableEntityException({ statusCode: 422, message: 'Validation failed', errors: byField });
}

/** Shared by main.ts and the e2e specs so both run the same pipeline. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, exceptionFactory: validationFailed }),
  );
  app.enableShutdownHooks();
}
