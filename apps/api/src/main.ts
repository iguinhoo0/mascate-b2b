import './carregar-env';
import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { PASTA_UPLOADS_LOCAL } from './modules/arquivos/armazenamento.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Fotos gravadas localmente quando o R2 não está configurado (só em desenvolvimento).
  app.useStaticAssets(PASTA_UPLOADS_LOCAL, { prefix: '/uploads/' });
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.WEB_URL ?? 'http://localhost:3000',
    credentials: true,
  });
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
  await app.listen(port);
  console.log(`API do Mascate rodando na porta ${port}`);
}

void bootstrap();
