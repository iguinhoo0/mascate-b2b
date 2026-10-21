# Mascate B2B

Marketplace B2B de leads: lotes de estoque aparecem em pregões ao vivo, um pregão por
categoria, compradores demonstram interesse e o vendedor recebe o contato do comprador.
A venda acontece fora da plataforma. Fase atual: MVP de validação, operado manualmente
pelo admin (Igor) via WhatsApp.

Leia antes de mudar regra de negócio: `docs/escopo.md`, `docs/arquitetura.md`,
`docs/decisoes.md` (decisões posteriores aos dois primeiros; vale o que estiver lá).
Referência visual de cada tela: `docs/mockups/` (abra o HTML no navegador).
`docs/ideias.md` guarda ideias ainda não decididas: não implemente nada de lá sem pedido explícito.

## Regras de negócio que nunca podem ser quebradas
- Anonimato: NENHUMA resposta da API para o comprador pode conter dados do vendedor
  (razão social, nome, CNPJ, contato, logo). O nome do produto também não pode
  identificar o vendedor. Use sempre os DTOs de `packages/shared/src/dtos.ts`, nunca a
  entidade do Prisma, e use `select` explícito nas queries do comprador.
- Cada pregão tem UMA categoria. Nunca misturar categorias num pregão.
- A lista prévia do pregão mostra nome do produto, subcategoria e foto, em ordem
  alfabética, sem quantidade ou condições. Preço só aparece pra quem está logado
  (`GET /pregoes/proximos/comprador`, com `SessaoGuard`); a versão pública
  (`GET /pregoes/proximos`, home e link de divulgação) nunca leva preço.
- Interesse só é aceito se o slot do lote está no palco agora e o comprador está
  aprovado. Um interesse por comprador por lote por pregão.
- O estado do pregão vem do banco (slots com início e fim). Não guarde estado do
  pregão em memória.
- Datas em UTC no banco; exibição em America/Sao_Paulo.
- Dinheiro em centavos (inteiro).
- Nada público pode revelar se um e-mail ou CNPJ já está cadastrado (respostas iguais nos dois casos).
- O papel admin só vale para os e-mails listados em `ADMIN_EMAIL` (separados por vírgula). Rotas admin sempre com `SessaoGuard` + `@Papeis('admin')`.
- Rota nova que recebe dado de fora: schema Zod com limites máximos e, se for sensível, `@Throttle` (ver `common/limites.ts`).
- Mudou algo que aparece em `/pregoes/proximos` ou em `/p/<id>`? Invalide `CACHE_PROXIMOS` (limpa as duas).
- A página pública `/p/<id>` segue as regras da lista prévia: nada de preço, condições ou vendedor.
- Todo comprador se cadastra (CNPJ conferido). Não guarde contato de quem não se cadastrou.

## Escopo do MVP
- Únicos usuários com login: compradores e o admin. Vendedores não acessam; o admin
  cadastra vendedores e lotes e repassa leads pelo WhatsApp.
- Único e-mail enviado: código de login (6 dígitos, 10 min, só o hash no banco).
- Admin cria, monta e publica cada pregão manualmente.
- Leads gratuitos: o preço da faixa só é calculado e exibido no admin.
- Sem cobrança, sem notificações automáticas, sem Redis, sem Sentry.
- Antes de adicionar um serviço externo ou dependência grande, pergunte.

## Stack
- Monorepo pnpm + Turborepo, Node 22
- `apps/web`: Next.js 16 (App Router), Tailwind 4. shadcn/ui quando precisar de componentes.
- `apps/api`: NestJS 11, Socket.io, @nestjs/schedule
- `packages/db`: Prisma 7 (generator `prisma-client`, driver adapter `@prisma/adapter-pg`) + Postgres no Neon
- `packages/shared`: Zod 4, DTOs, constantes (categorias, faixas de lead, parâmetros do pregão)

## Comandos (na raiz)
- `pnpm install` e depois `pnpm db:generate`
- `pnpm dev` — web (3000) e API (3001)
- `pnpm build` / `pnpm typecheck` / `pnpm test`
- `pnpm db:migrate` (cria migration em dev) / `pnpm db:deploy` / `pnpm db:seed` / `pnpm db:studio`
- `pnpm db:teste --email <e-mail>` cria comprador e vendedor de teste; `pnpm db:teste --remover` apaga

## Convenções
- Código, tabelas e rotas em português do domínio (lote, pregão, interesse); termos
  técnicos em inglês (service, controller, dto).
- Validação com Zod nos dois lados; schemas em `packages/shared`.
- Toda regra de negócio fica na API; a web só exibe e chama a API. A web nunca acessa o banco.
- Mudança no motor do pregão ou nas regras de interesse exige teste (vitest).
- Identidade visual: amarelo #FFD400, laranja #FF5A1F, preto #111111; Archivo Black
  nos títulos (caixa alta) e Archivo no texto. Tokens em `apps/web/src/app/globals.css`.
- Commits direto na `main`, mensagens curtas em português.
