# Mascate B2B

Pregões B2B ao vivo de lotes de estoque. O comprador vê o lote no palco, demonstra
interesse e o vendedor recebe o contato. MVP de validação.

## Rodando localmente

Pré-requisitos: Node 22 e pnpm 10.

```bash
pnpm install
cp .env.example .env        # preencha DATABASE_URL e DIRECT_URL (Neon) e ADMIN_EMAIL
pnpm db:generate
pnpm db:migrate --name init # primeira vez: cria as tabelas
pnpm db:seed                # categorias, subcategorias e o usuário admin
pnpm dev                    # web em http://localhost:3000 e API em http://localhost:3001
```

## Estrutura

```
apps/web        Next.js: área do comprador, sala do pregão e painel admin
apps/api        NestJS: regras de negócio, motor do pregão, Socket.io
packages/db     Prisma: schema, migrations e seed
packages/shared Zod, DTOs e constantes compartilhadas
docs/           escopo, arquitetura, marca, decisões e mockups das telas
```

## Deploy

Railway com dois serviços a partir deste repositório (push na `main` publica):

| Serviço | Build | Start |
| --- | --- | --- |
| api | `pnpm install && pnpm --filter @mascate/api... build` | `pnpm db:deploy && pnpm --filter @mascate/api start` |
| web | `pnpm install && pnpm --filter @mascate/web... build` | `pnpm --filter @mascate/web start` |

Variáveis de ambiente: ver `.env.example`.
