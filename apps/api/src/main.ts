import './carregar-env';
import 'reflect-metadata';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { emProducao, validarAmbiente } from './common/env';
import { ErrosFilter } from './common/erros.filter';
import { PASTA_UPLOADS_LOCAL } from './modules/arquivos/armazenamento.service';

async function bootstrap() {
  const problemas = validarAmbiente();
  if (problemas.length) {
    console.error(`A API não vai subir. Corrija as variáveis de ambiente:\n- ${problemas.join('\n- ')}`);
    process.exit(1);
  }
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // No Railway há um proxy na frente: o IP real vem do X-Forwarded-For (limites por IP).
  if (emProducao()) app.set('trust proxy', 1);
  // Cabeçalhos de segurança. As fotos locais (dev) são lidas pela web em outra origem.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.useGlobalFilters(new ErrosFilter(app.get(HttpAdapterHost).httpAdapter));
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
