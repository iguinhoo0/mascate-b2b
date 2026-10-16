# apps/api (NestJS)

- `src/main.ts` carrega o `.env` da raiz, cookie-parser e CORS com credenciais para `WEB_URL`.
- `src/prisma/`: `PrismaService` global; use `this.prisma.db`. A conexão abre sob demanda.
- `src/modules/<dominio>/`: um módulo por domínio (auth, empresas, lotes, pregoes, interesses, metricas).
  Controller fino, regra no service, mapeamento para DTO em `*.mapper.ts` (testável sem banco).
- Rotas do admin exigem papel `admin` verificado na API (guard), nunca só no front.
- Jobs do pregão com `@nestjs/schedule`, rodando só em horário de pregão (o Neon hiberna fora dele).
- Testes: `*.test.ts` ao lado do código, com vitest (`pnpm --filter @mascate/api test`).
