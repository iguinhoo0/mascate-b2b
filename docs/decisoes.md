# Decisões posteriores ao escopo e à arquitetura

Estas decisões foram tomadas depois de `escopo.md` e `arquitetura.md` e valem por cima deles.

## Categorias (out/2026)
- O Mascate não é só de alimentos: terá lotes de vários tipos (alimentos, EPI, rolamentos, etc.).
- **Cada pregão tem uma única categoria**, escolhida pelo admin ao criar o pregão. Nunca mistura categorias.
- A primeira categoria ativa é Alimentos e Bebidas; as demais entram ativando a categoria no banco.
- Campos específicos de alimentos (validade, conservação, registro sanitário) são opcionais no lote.
- Os textos do site são genéricos ("lotes de estoque"), não falam só de alimentos.

## Operação do MVP
- Vendedor não tem login. Igor cadastra vendedor e lotes no admin e conversa pelo WhatsApp (concierge).
- Nenhuma notificação automática: o único e-mail é o código de login de 6 dígitos.
- Admin cria e publica cada pregão manualmente. Sem grade automática.
- Sem CNPJ próprio e sem registro no INPI durante o MVP.

## Admin · interesses
- Cada interesse mostra os dados completos do vendedor (empresa, CNPJ, contato, WhatsApp),
  para saber a quem avisar, e os dados completos do comprador (razão social, CNPJ, responsável,
  WhatsApp, e-mail, observação), visíveis só para o admin.
- Antes do aceite, o vendedor recebe só o perfil anônimo (segmento, porte, cidade/UF, quantidade).
  Depois do aceite, recebe o contato completo do comprador.

## Identidade visual
- Estilo escolhido: "Oferta relâmpago" (opção 2), para transmitir imediatismo.
- Paleta: amarelo #FFD400, laranja #FF5A1F, laranja escuro #C2410C, preto #111111, branco.
  Substitui a paleta terrosa descrita em `marca.md`.
- Fontes: Archivo Black (títulos, caixa alta) e Archivo (texto).
- Wordmark: "MASCATE" seguido de "B2B" em amarelo sobre preto.

## Técnicas
- Prisma 7: generator `prisma-client` com driver adapter `@prisma/adapter-pg`.
  `DATABASE_URL` (com pooling) é usada pela aplicação; `DIRECT_URL` pelas migrations.
- NestJS 11 (CommonJS) e Next.js 16.
