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

## Cadastro do comprador
- No cadastro o comprador escolhe **categorias** ("O que você compra?"), não subcategorias
  (tabela `CompradorCategoria`). Categorias ainda inativas também aparecem, para medir demanda.
- Os dados da empresa (razão social, CNAE, cidade/UF) vêm sempre da BrasilAPI, consultada de
  novo no envio; o formulário só manda CNPJ, porte e os dados do responsável.
- Só CNPJ com situação ATIVA. A empresa nasce `pendente` e o código de login é enviado na hora:
  o comprador já entra e assiste aos pregões, mas só demonstra interesse depois de aprovado.
- Login: código de 6 dígitos, 10 min, até 5 tentativas por código, no máximo 1 envio por minuto
  e 5 por hora por e-mail. A resposta é a mesma exista ou não o e-mail.
- Sem `RESEND_API_KEY` em desenvolvimento, o código aparece no log da API.

## Lotes
- Todo lote tem **categoria** (obrigatória) e subcategoria opcional; o pregão usa a categoria.
- Formas de pagamento em texto livre ("Pix ou boleto 28 dias"), separadas por " · ".
- Validade informada como mês/ano e guardada como o 1º dia do mês (UTC).
- Para aprovar: pelo menos 1 foto e checagem de anonimato (telefone, e-mail, site, rede social,
  pedido de contato ou nome do vendedor no nome/descrição/marca). Se a checagem acusar algo,
  o admin precisa confirmar que conferiu; a API exige essa confirmação.
- Fotos no Cloudflare R2. Sem as variáveis do R2, em desenvolvimento, ficam em `apps/api/uploads`.
