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
pnpm db:teste --email seu+comprador@gmail.com   # comprador aprovado e vendedor com 5 lotes (só para testes; --remover apaga)
pnpm dev                    # web em http://localhost:3000 e API em http://localhost:3001
```

## O que já funciona

| Área | Telas |
| --- | --- |
| Público | Página inicial com o próximo pregão ao vivo, cadastro do comprador por CNPJ (2 passos), login com código de 6 dígitos |
| Comprador | Próximos pregões, sala do pregão ao vivo (tempo real), meus interesses |
| Admin | Métricas da validação, empresas (aprovar compradores, cadastrar vendedores), lotes com fotos, montar e publicar pregões, interesses (leads) com mensagens prontas de WhatsApp |
| Motor | Início automático, troca de lote, repescagem e encerramento, com eventos Socket.io |

### Testando localmente

- Sem `RESEND_API_KEY`, o código de login aparece no terminal da API.
- Sem as variáveis do R2, as fotos dos lotes ficam em `apps/api/uploads`.
- Para um pregão de teste rápido, monte com 1 minuto por lote e 0,5 de repescagem.
- O login aceita no máximo 5 códigos por hora por e-mail; se travar nos testes, apague a tabela `CodigoLogin` pelo `pnpm db:studio`.

## Estrutura

```
apps/web        Next.js: área do comprador, sala do pregão e painel admin
apps/api        NestJS: regras de negócio, motor do pregão, Socket.io
packages/db     Prisma: schema, migrations e seed
packages/shared Zod, DTOs e constantes compartilhadas
docs/           escopo, arquitetura, marca, decisões e mockups das telas
```

## Deploy

Railway com dois serviços a partir deste repositório (push na `main` publica). Em ambos, defina `NODE_ENV=production`.

| Serviço | Build | Start |
| --- | --- | --- |
| api | `pnpm install && pnpm --filter @mascate/api... build` | `pnpm db:deploy && pnpm --filter @mascate/api start` |
| web | `pnpm install && pnpm --filter @mascate/web... build` | `pnpm --filter @mascate/web start` |

A web roda o servidor standalone do Next (`.next/standalone`). As variáveis `NEXT_PUBLIC_*` entram no build:
defina antes de construir. A API recusa subir em produção se faltar alguma variável obrigatória
(ver `apps/api/src/common/env.ts`). Lista completa no `.env.example`.

Backup: configure os segredos `DIRECT_URL` e `BACKUP_PASSPHRASE` no GitHub para o workflow diário.
