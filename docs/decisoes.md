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

## Pregões e motor
- Rascunho já guarda a ordem como slots principais (com horários planejados); salvar reescreve os slots.
  Edição só antes do início; depois disso a ordem trava.
- Publicar exige pelo menos 1 lote e início no futuro. Despublicar volta para rascunho (só antes do início).
- O motor não consulta o banco o tempo todo: só nos marcos (início, virada de slot, fim de fase),
  calculados a partir dos slots. Assim o Neon hiberna fora dos pregões.
- Ao fim do bloco principal o motor cria os slots de repescagem (lotes sem interesse, ordem aleatória,
  até o máximo do pregão). Sem lotes para repescar, o pregão encerra direto.
- Eventos Socket.io no namespace `/pregao` (sala `pregao:<id>`): `slot:changed` e `phase:changed`.
- "Copiar lista para WhatsApp" monta o convite com os itens em ordem alfabética.

## Área do comprador
- Pregões, sala e meus interesses exigem login. Comprador pendente assiste à sala, mas o botão
  "Tenho interesse" fica bloqueado (a API também recusa).
- "Do seu interesse" = pregão de uma categoria que o comprador escolheu no cadastro.
- A sala corrige o relógio pelo horário do servidor, atualiza pelo Socket.io e tem polling de 15 s
  como reserva. Se o cronômetro zera e o aviso não chega, ela busca o estado de novo.
- Presença na sala: um registro por comprador a cada 10 minutos (métrica de compradores presentes).

## Admin · interesses e métricas
- Cada interesse tem prazo de 24h (só exibido; o admin decide manualmente). Aguardando aparece do mais antigo.
- Botões geram a mensagem pronta no WhatsApp: aviso ao vendedor (só perfil anônimo + quantidade +
  observação + preço da faixa), contato do comprador ao vendedor (depois do aceite) e aviso ao comprador.
  Os cliques registram `vendedorAvisadoEm` e `contatoEnviadoEm`.
- Métricas calculadas direto do banco, pelos pregões encerrados no período (semana ou todo o teste).
  Vendedores ativos = vendedores com lote em pregão nos últimos 7 dias.

## Segurança (revisão de 17/10/2026)
- Cadastro e consulta de CNPJ não revelam quem já está no Mascate. Cadastro repetido (CNPJ ou e-mail)
  responde igual a um cadastro novo; se o e-mail já existe, ele recebe um código de login.
- Login: 1 código/min, 5/hora e 10/dia por e-mail; 3 códigos queimados em 24h travam o e-mail por 24h.
  O e-mail do código é enviado sem esperar o Resend (o tempo de resposta não revela cadastro).
- Admin: o papel só vale para os e-mails em `ADMIN_EMAIL` (lista separada por vírgula); sessão de 7 dias (comprador: 15).
- Recusar um comprador derruba as sessões dele; recusado não entra na sala nem no socket.
- Limites por IP em todas as rotas (120/min e 2.000/h), mais apertados em código, login, CNPJ, cadastro
  e interesse. `trust proxy` ligado em produção para ler o IP real atrás do Railway.
- Fotos reprocessadas com sharp: só imagem válida, máx. 1600px, WEBP, sem EXIF (GPS e aparelho).
- Cabeçalhos de segurança: helmet na API; CSP, X-Frame-Options, nosniff, Referrer-Policy e HSTS na web.
- Erros inesperados respondem mensagem genérica; o detalhe fica só no log.
- Em produção (NODE_ENV=production ou Railway) a API não sobe se faltar variável obrigatória.
- Cache em memória de próximos pregões e categorias: visitas não acordam o Neon. Publicar, despublicar,
  editar pregão ou lote e as mudanças de fase do motor invalidam o cache.
- Limpeza diária às 04:10: sessões vencidas, códigos com mais de 2 dias, presenças com mais de 400 dias.
- LGPD: termos e política de privacidade (rascunho para revisão jurídica; preencher
  `NEXT_PUBLIC_RESPONSAVEL` e `NEXT_PUBLIC_CONTATO_EMAIL`) e exclusão de conta pelo comprador.
- Backup diário cifrado pelo GitHub Actions (`.github/workflows/backup.yml`).

## Pedido mínimo do lote
- O vendedor define o mínimo **por quantidade** (unidades de venda) **ou por valor** (R$ em compras), campo `tipoMinimo`.
- Só o campo do tipo escolhido fica preenchido. Quantidade mínima não passa do lote; valor mínimo não passa do valor total.
- A sala mostra "Mínimo: 50" ou "Pedido mínimo: R$ 5.000,00 em compras".

## Aquisição de compradores (17/10/2026)
- **Página pública do pregão** `/p/<id>`: categoria, data, contagem e a lista prévia (nome, subcategoria e foto,
  em ordem alfabética). Nada de preço, quantidade, condições ou vendedor. Rascunho dá 404. Tem prévia de
  link (imagem OG) para WhatsApp e redes. API: `GET /pregoes/:id/publico`, em cache; invalidar
  `CACHE_PROXIMOS` limpa junto o cache de todas as páginas públicas.
- **Origem do cadastro**: links com `?origem=<slug>` (letras minúsculas, números, - e _). A web guarda o
  primeiro toque por 30 dias e manda no cadastro. Origem inválida vira vazia (não trava o cadastro).
  Métricas mostram o funil por origem: cadastros, aprovados, foram a um pregão, deram interesse.
  "Copiar lista para WhatsApp" já usa `/p/<id>?origem=whatsapp-lista`.
- **Todo comprador se cadastra**, venha de onde vier (campanha, convite, página do pregão). Não existe lista
  de "avise-me" sem cadastro: as categorias escolhidas no cadastro são o aviso. Para chamar antes de um
  pregão, Empresas → Compradores filtra por categoria e copia os contatos dos aprovados.
- **Convite do comprador**: comprador aprovado tem um link `/cadastro?convite=<código>` em Meus interesses.
  O cadastro guarda `indicadoPorId` e origem `convite-<código>`; nas métricas os convites somam numa linha só.
  Código inválido é ignorado em silêncio. Sem recompensa por indicação no MVP.
- **CNPJ** agora confere os dígitos verificadores e aceita o formato alfanumérico (valor de cada
  caractere = código ASCII − 48).

## Sessão e fotos (17/10/2026)
- Sessão do comprador: 15 dias (admin: 7). A tela não mostra a duração.
- Sessão vencida ou derrubada: qualquer chamada com 401 numa tela logada leva para
  `/login?expirou=1&volta=<página>`; a sessão também é conferida ao voltar para a aba e a cada 5 minutos.
  Depois do login o usuário volta para a página onde estava.
- Páginas públicas (home, `/p/<id>`) conferem a sessão no navegador e mostram o atalho para a área logada.
- Fotos: o banco guarda só a chave (`lotes/<id>/<arquivo>.webp`); a URL é montada na leitura com
  `R2_PUBLIC_URL` (endereço público do bucket, `https://pub-xxxx.r2.dev` ou domínio próprio).

## Preço na prévia pra quem está logado (21/10/2026)
- A lista prévia (`ItemListaPreviaDto`) ganhou `precoUnitarioCentavos` e `unidade`, sempre `null` na versão
  pública. `montarListaPrevia(lotes, comPreco)` só preenche quando `comPreco=true`.
- `GET /pregoes/proximos` continua público, sem preço (home e link de divulgação `/p/<id>`).
- `GET /pregoes/proximos/comprador` é a mesma lista, com preço, atrás de `SessaoGuard` (qualquer papel
  logado). Cache separado (`CACHE_PROXIMOS_COMPRADOR`), invalidado junto com `CACHE_PROXIMOS`.
- `/p/<id>` (página pública de divulgação) nunca leva preço, mesmo logado — é link externo, pode circular
  fora da plataforma.
