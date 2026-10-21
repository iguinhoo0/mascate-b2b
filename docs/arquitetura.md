# Mascate — Arquitetura do MVP

Oct 16, 2026 · @Igor

## Princípios do MVP

O MVP existe para responder duas perguntas: os compradores aparecem nos pregões e demonstram interesse? E os vendedores valorizam esses leads? Tudo o que não ajuda a responder isso fica de fora.

- **Operação manual pelo WhatsApp.** Igor cadastra vendedores e lotes, avisa vendedores sobre interesses, combina o aceite do lead e repassa o contato. Nenhuma notificação automática além do código de login.
- **Comprador é o único usuário externo com login.** O vendedor não acessa a plataforma no MVP; é atendido em modo concierge.
- **Painel admin é essencial**: é por ele que Igor opera e acompanha as métricas de validação.
- **Um e-mail só**: o código de 6 dígitos do login.
- **Sem CNPJ e sem INPI** enquanto o modelo não se provar. Leads gratuitos, sem cobrança no sistema.
- **Infra no plano gratuito ou no mínimo pago**, sem serviços de terceiros que não sejam indispensáveis (sem Sentry, sem ferramenta de analytics externa).

## Visão geral

Dois serviços próprios no Railway: a **web** (Next.js), que serve a área do comprador e o painel admin, e a **API** (NestJS), que concentra regras de negócio, tempo real e o motor do pregão. A web nunca fala com o banco direto; tudo passa pela API.

&#91;embedded content: visão geral · 2 serviços no Railway, 4 externos\]

Os vendedores não usam o sistema no MVP. Igor conversa com eles pelo WhatsApp e registra tudo no painel admin.

## Stack e hospedagem

| Camada | Escolha | Observação |
| --- | --- | --- |
| Linguagem | TypeScript em tudo | Tipos e validações compartilhados entre web e API |
| Web | Next.js (App Router), Tailwind, shadcn/ui | Área do comprador, sala do pregão e painel admin no mesmo app, separados por rota e papel |
| API | NestJS | Módulos: auth, empresas, lotes, pregões, interesses, métricas. Gateway Socket.io para o pregão |
| ORM | Prisma | Schema e migrations num pacote compartilhado |
| Banco | Postgres no Neon (plano gratuito) | Usar a connection string com pooling. Job do pregão só nos horários de pregão, para o banco hibernar fora deles e não passar das 100 horas de compute por mês |
| Validação | Zod | Mesmos schemas na web e na API |
| Tempo real | Socket.io | Só eventos de troca de lote e de fase; o estado vem da API |
| Agendamento | @nestjs/schedule | Sem Redis e sem fila no MVP |
| E-mail | Resend (plano gratuito) | Apenas o código de login |
| Fotos | Cloudflare R2 (plano gratuito) | Upload pelo painel admin |
| CNPJ | BrasilAPI | Consulta no cadastro do comprador e no cadastro de vendedor pelo admin |
| Hospedagem | Railway (Hobby) | Dois serviços, web e api, com deploy automático da branch main |
| DNS | Cloudflare (gratuito) | mascateb2b.com.br → web; api.mascateb2b.com.br → API |
| Logs e erros | Logs do Railway | Sem Sentry no MVP |

Fuso horário: tudo gravado em UTC no banco e exibido em America/Sao\_Paulo. A grade de pregões é configurada em horário de Brasília.

## Escopo funcional mínimo

**Área do comprador**

| Tela | O que faz |
| --- | --- |
| Página inicial | Explica o Mascate, mostra a próxima sessão de pregão e leva ao cadastro |
| Cadastro | CNPJ (consulta na BrasilAPI), nome do responsável, e-mail, WhatsApp e subcategorias de interesse. Fica aguardando aprovação do admin |
| Login | E-mail e código de 6 dígitos |
| Próximos pregões | Pregões publicados, com data, horário e a lista dos itens: nome do produto, subcategoria e foto, em ordem alfabética, sem quantidade nem condições. Preço só na versão logada (`/pregoes/proximos/comprador`) |
| Sala do pregão | Lote atual com todos os campos, cronômetro, contador de lotes restantes, aviso de repescagem, botão "Tenho interesse" com quantidade e observação opcionais |
| Meus interesses | Lista dos interesses com a situação: aguardando, vendedor vai entrar em contato, não seguiu |

Antes da aprovação, o comprador pode assistir à sala, mas o botão de interesse fica bloqueado.

**Painel admin (Igor)**

| Tela | O que faz |
| --- | --- |
| Métricas | Indicadores de validação (ver seção Métricas) |
| Empresas | Aprovar ou recusar compradores; cadastrar vendedores com CNPJ, contato e WhatsApp |
| Lotes | Cadastro e edição com fotos, a partir da lista que o vendedor mandou no WhatsApp |
| Grade e pregões | Criar o pregão com data e horário, escolher os lotes, definir a ordem e publicar. Até o início dá para ajustar |
| Pregão ao vivo | Acompanhar o pregão em andamento: lote no palco, compradores na sala, interesses chegando |
| Interesses | Cada interesse com lote, vendedor e perfil do comprador. Botão de WhatsApp com a mensagem pronta para o vendedor; marcar como aceito ou recusado. Ao aceitar, aparece o contato completo do comprador para repassar |

**Fora do MVP**

- Área e login do vendedor, cadastro de lote pelo vendedor e agenda do vendedor.
- Todos os e-mails e notificações automáticas, exceto o código de login.
- Créditos, cobrança e faixas de preço do lead (o preço da faixa pode ser só calculado e exibido no admin).
- Prazo de 24h automático: Igor controla o aceite manualmente.
- Rodízio automático por vendedor: Igor monta a ordem do pregão no admin.
- Grade fixa automática, pregões por subcategoria e grade elástica. No MVP, cada pregão é criado e publicado por Igor, para nenhum ir ao ar vazio.

## Motor do pregão

A linha do tempo do pregão é calculada e gravada no banco antes de começar. O servidor não guarda estado em memória: se a API reiniciar no meio de um pregão, ele continua exatamente de onde estava.

**Montagem**

1. Igor cria o pregão no admin com data e horário, escolhe os lotes e define a ordem.
2. Ao publicar, a API grava um `slot` por lote com `inicio` e `fim` exatos (pregão das 08:00, lote 3: 08:10:00 a 08:15:00).
3. A partir daí a ordem fica travada; mudanças só antes do início.

**Durante o pregão**

- O lote no palco é sempre o slot cujo intervalo contém a hora atual; a API não precisa "avançar" nada.
- Ao entrar na sala, o cliente busca o slot atual e a hora do servidor, e calcula o cronômetro localmente, corrigindo a diferença do relógio do aparelho.
- Um job a cada poucos segundos, só nos horários de pregão, detecta a virada de slot e emite pelo Socket.io `slot:changed`. O evento só avisa; o cliente busca o lote novo pela API.
- Se a conexão cair, o cliente consulta a API ao reconectar e segue normalmente. Sem websocket, um polling a cada 15 segundos mantém a sala funcionando.

**Repescagem**

1. Quando o último slot principal termina, o job seleciona os lotes sem nenhum interesse, sorteia a ordem e grava os slots de repescagem com 2 minutos cada, até 10 lotes.
2. Emite `phase:changed` e a sala mostra o aviso de repescagem.
3. Ao fim do último slot, o pregão é marcado como encerrado.

**Estados**

| Entidade | Estados |
| --- | --- |
| Pregão | rascunho → publicado → ao vivo → repescagem → encerrado |
| Slot | pendente → no palco → encerrado |

**Regras que a API garante**

- Interesse só é aceito enquanto o slot do lote está no palco e o comprador está aprovado.
- Um interesse por comprador por lote em cada pregão.
- Nenhuma resposta da API para o comprador inclui dados do vendedor. O comprador recebe um DTO próprio do lote, nunca a entidade completa. A listagem prévia do pregão expõe só nome do produto e subcategoria, em ordem alfabética, para não revelar a ordem.

## Modelo de dados

Entidades do MVP. Valores em dinheiro são guardados em centavos (inteiro) para evitar erro de arredondamento; datas em UTC.

| Entidade | Campos principais | Observação |
| --- | --- | --- |
| Empresa | cnpj (único), razão social, nome fantasia, CNAE, cidade, UF, porte, papel (comprador ou vendedor), status (pendente, aprovada, recusada), WhatsApp, disposição a pagar (só vendedor) | Vendedores são cadastrados por Igor |
| Usuario | empresa, nome, e-mail (único), papel (comprador ou admin), último login | Só compradores e admin têm usuário |
| CodigoLogin | e-mail, hash do código, expira em, tentativas, usado em | Código nunca é guardado em texto puro |
| Sessao | usuário, expira em | Sessão de 15 dias (admin: 7) em cookie httpOnly |
| Subcategoria | nome, slug | As 12 subcategorias de Alimentos |
| CompradorSubcategoria | empresa, subcategoria | O que cada comprador segue |
| Lote | vendedor, subcategoria, nome, descrição, preço unitário, unidade, quantidade total, quantidade mínima, pagamento, frete, cidade/UF de origem, disponibilidade, validade, conservação, registro sanitário, marca do produto, status | Valor total = preço × quantidade, calculado |
| LoteFoto | lote, URL no R2, ordem | Até 5 por lote |
| Pregao | início, fim, status | Criado e publicado por Igor; categoria fixa Alimentos no MVP |
| Slot | pregão, lote, fase (principal ou repescagem), ordem, início, fim | É a linha do tempo do pregão |
| Interesse | slot, lote, empresa compradora, usuário, quantidade, observação, status (aguardando, aceito, recusado), faixa de preço do lead, decidido em, resultado da venda | Cada interesse é um lead |
| PresencaSala | pregão, usuário, entrou em, saiu em | Alimenta a métrica de compradores presentes |

Relações principais: uma Empresa vendedora tem muitos Lotes; um Pregao tem muitos Slots; cada Slot aponta para um Lote; um Interesse liga um comprador a um Slot.

## Autenticação

Login sem senha, com código de 6 dígitos enviado por e-mail. Implementação própria na API, simples o bastante para não precisar de biblioteca de auth.

1. O usuário informa o e-mail.
2. Se o e-mail existir, a API gera o código, guarda só o hash com validade de 10 minutos e envia pelo Resend. Se não existir, a resposta é a mesma, para não revelar quais e-mails estão cadastrados.
3. O usuário digita o código; a API compara com o hash.
4. Código certo: cria a sessão de 15 dias (admin: 7) em cookie httpOnly, secure e SameSite. O código é marcado como usado.

**Proteções**

- No máximo 5 tentativas por código; depois disso, é preciso pedir outro.
- No máximo 1 envio por minuto e 5 por hora por e-mail.
- Rotas do admin exigem papel admin, verificado na API (o front só esconde as telas).
- Igor é o único admin, criado por seed.

**Cookie entre domínios**: web em mascateb2b.com.br e API em api.mascateb2b.com.br compartilham o cookie definido no domínio .mascateb2b.com.br.

## Métricas no painel admin

Todas calculadas direto do banco, sem ferramenta externa. A tela de métricas é a primeira do admin, com filtro por período (semana, todo o teste) e por pregão.

| Métrica | Como é calculada | Meta da validação |
| --- | --- | --- |
| Compradores presentes por pregão | Usuários únicos em PresencaSala no pregão | 20 ou mais |
| Retorno de compradores | % dos compradores que estiveram em 2 ou mais pregões na semana | 40% ou mais |
| Lotes com interesse | % dos slots principais com ao menos 1 interesse | 30% ou mais |
| Interesses por lote | Média de interesses nos lotes que tiveram algum | 2 ou mais |
| Recuperação na repescagem | % dos slots de repescagem com interesse | 10% ou mais |
| Taxa de aceite | Interesses aceitos ÷ interesses decididos | 70% ou mais |
| Tempo até o aceite | Mediana entre o interesse e a decisão registrada por Igor | Menos de 4 horas |
| Leads que viraram venda | Resultado registrado por Igor após falar com o vendedor | 1 em cada 10 ou melhor |
| Disposição a pagar | Vendedores marcados como "pagaria o preço da faixa" | 60% ou mais |
| Compradores cadastrados e aprovados | Contagem por status | 50 na estreia, 150 a 200 ao fim |
| Vendedores ativos | Vendedores com lote em pregão na semana | 10 ou mais |

Além dos números, a tela mostra os últimos pregões em lista (compradores presentes, lotes, interesses) para Igor perceber rápido se um horário funciona melhor que outro.

Dois campos existem só para alimentar métricas, preenchidos por Igor a partir das conversas no WhatsApp: o **resultado da venda** em cada interesse aceito (vendeu, não vendeu, sem resposta) e a **disposição a pagar** em cada vendedor (sim, não, talvez).

## Estrutura do monorepo e deploy

pnpm workspaces + Turborepo, um único repositório no GitHub.

```
mascate/
├── CLAUDE.md
├── docs/                    # escopo, marca e arquitetura exportados
├── apps/
│   ├── web/                 # Next.js
│   │   ├── CLAUDE.md
│   │   └── src/app/
│   │       ├── (publico)/   # início, cadastro, login
│   │       ├── (comprador)/ # pregões, sala, meus interesses
│   │       └── admin/       # métricas, empresas, lotes, pregões, interesses
│   └── api/                 # NestJS
│       ├── CLAUDE.md
│       └── src/modules/
│           ├── auth/
│           ├── empresas/
│           ├── lotes/
│           ├── pregoes/     # motor, job e gateway Socket.io
│           ├── interesses/
│           └── metricas/
├── packages/
│   ├── db/                  # schema.prisma, migrations, seed
│   └── shared/              # schemas Zod, tipos, constantes (subcategorias, faixas)
├── turbo.json
└── pnpm-workspace.yaml
```

**Ambientes**

| Ambiente | Banco | Onde roda |
| --- | --- | --- |
| Local | Branch de desenvolvimento no Neon | Máquina do Igor |
| Produção | Branch principal no Neon | Railway |

**Deploy**

- Push na `main` faz o Railway construir e publicar web e API.
- Migrations do Prisma rodam no início do deploy da API (`prisma migrate deploy`).
- GitHub Actions roda lint e typecheck em cada push. Testes automatizados só no motor do pregão e nas regras de interesse, que são as partes que não podem falhar ao vivo.
- Variáveis de ambiente no Railway: conexão do Neon, chave do Resend, credenciais do R2, segredo de sessão e URLs da web e da API.

## Rascunho do CLAUDE.md

Versão inicial do arquivo da raiz. As regras de negócio vêm primeiro porque são o que o Claude Code mais precisa saber para não errar.

```markdown
# Mascate

Marketplace B2B de leads: lotes de alimentos aparecem em pregões ao vivo,
compradores demonstram interesse e o vendedor recebe o contato do comprador.
A venda acontece fora da plataforma. Fase atual: MVP de validação, operado
manualmente pelo admin (Igor) via WhatsApp.

## Regras de negócio que nunca podem ser quebradas
- Anonimato: NENHUMA resposta da API para o comprador pode conter dados do
  vendedor (razão social, nome, CNPJ, contato, logo). O nome do produto
  também não pode identificar o vendedor. Use sempre os DTOs de
  comprador em `packages/shared`, nunca a entidade do Prisma.
- Interesse só é aceito se o slot do lote está no palco agora e o comprador
  está aprovado. Um interesse por comprador por lote por pregão.
- O estado do pregão vem do banco (slots com início e fim). Não guarde estado
  do pregão em memória.
- Datas em UTC no banco; exibição em America/Sao_Paulo.
- Dinheiro em centavos (inteiro).

## Escopo do MVP
- Únicos usuários com login: compradores e o admin. Vendedores não acessam.
- Único e-mail enviado: código de login (6 dígitos, 10 min, hash no banco).
- Sem cobrança, sem notificações automáticas, sem Redis, sem Sentry.
- Antes de adicionar um serviço externo ou dependência grande, pergunte.

## Stack
- Monorepo pnpm + Turborepo
- apps/web: Next.js (App Router), Tailwind, shadcn/ui
- apps/api: NestJS, Socket.io, @nestjs/schedule
- packages/db: Prisma + Postgres (Neon)
- packages/shared: Zod, tipos, constantes

## Comandos
- `pnpm dev` — web e API em modo dev
- `pnpm lint` / `pnpm typecheck`
- `pnpm test` — testes do motor do pregão e de interesses
- `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:studio`

## Convenções
- Código, nomes de tabelas e rotas em português do domínio (lote, pregão,
  interesse); termos técnicos em inglês (service, controller, dto).
- Validação com Zod nos dois lados, schemas em packages/shared.
- Toda regra de negócio fica na API; a web só exibe e chama a API.
- Mudança no motor do pregão ou nas regras de interesse exige teste.

## Documentação
- docs/escopo.md, docs/arquitetura.md, docs/marca.md
```

Os CLAUDE.md de `apps/web` e `apps/api` ficam curtos: estrutura de pastas do app, padrões de componentes ou módulos e como rodar só aquele app.

## Custos e pontos em aberto

**Custo mensal da infraestrutura**

| Serviço | Plano | Custo estimado |
| --- | --- | --- |
| Railway (web + API) | Hobby, US$ 5 com US$ 5 de uso incluso | R$ 26 a 52 |
| Neon | Gratuito | R$ 0 |
| Resend | Gratuito (3.000 e-mails/mês) | R$ 0 |
| Cloudflare R2 e DNS | Gratuito | R$ 0 |
| Domínio mascateb2b.com.br | Anual | cerca de R$ 40 por ano |
| **Total** |  | **cerca de R$ 30 a 60 por mês** |

Dólar convertido a cerca de R$ 5,20. Marketing fica no planejamento próprio.

**Pontos em aberto**

- [ ] Páginas de termos de uso e política de privacidade, com Igor como pessoa física responsável pelos dados.
- [ ] Layout das telas (próxima discussão), usando a marca já definida.
- [ ] Backup do banco: avaliar um `pg_dump` diário por GitHub Actions além do que o Neon oferece no plano gratuito.
- [ ] Revisar o limite de compute do Neon depois das primeiras semanas de pregão.
