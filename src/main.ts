import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter';

import { WinstonModule, utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.ms(),
            nestWinstonModuleUtilities.format.nestLike('KPSS_App', {
              prettyPrint: true,
              colors: true,
            })
          ),
        }),
      ],
    }),
  });

  // Configure CORS to allow requests from frontend(s).
  // FRONTEND_URL or FRONTEND_URLS (comma-separated) must be provided via environment.
  const frontendEnv = process.env.FRONTEND_URLS || process.env.FRONTEND_URL;
  if (!frontendEnv) {
    // Fail fast to avoid hardcoded URLs in source code.
    console.error('Missing FRONTEND_URL or FRONTEND_URLS environment variable. Aborting startup.');
    process.exit(1);
  }
  const allowedOrigins = frontendEnv
    .split(',')
    .map(u => u.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin: string, callback: (arg0: Error | null, arg1: boolean) => any) => {
      // allow non-browser requests (e.g., curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('CORS policy: Origin not allowed'), false);
    },
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });
  app.setGlobalPrefix('/api');
  app.useGlobalFilters(new DatabaseExceptionFilter());
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
