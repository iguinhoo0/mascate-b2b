# Leilão Comercial — Escopo do Negócio e do MVP

Oct 15, 2026 · @Igor

## Visão geral

O Leilão Comercial é um marketplace B2B de geração de leads: empresas vendedoras apresentam lotes em pregões ao vivo, empresas compradoras demonstram interesse, e o vendedor recebe o contato de quem quer comprar. A venda acontece fora da plataforma.

O formato é um **pregão**: todos os compradores veem o mesmo produto ao mesmo tempo, por tempo limitado, sem saber o que vem a seguir. Isso força a decisão sobre o item atual e evita que o produto mais barato sempre leve a venda.

| Para quem | Proposta de valor |
| --- | --- |
| Vendedor | Anunciar é grátis. Só paga quando recebe um lead quente: uma empresa que já viu preço, pagamento e frete e quer conversar. |
| Comprador | Acesso a lotes B2B com condições claras, em horários fixos, sem precisar negociar com dezenas de fornecedores. |
| Plataforma | Receita por lead entregue, sem intermediar pagamento, nota fiscal ou logística. |

O primeiro segmento é **Alimentos**, onde já existem contatos de vendedores.

## Papéis e usuários

Três papéis usam a plataforma. Uma mesma pessoa pode representar uma empresa, e cada empresa tem um único papel no MVP.

| Papel | Quem é | O que faz na plataforma |
| --- | --- | --- |
| Vendedor | Indústria, distribuidor ou atacadista com estoque para vender | Cadastra lotes, inscreve lotes em pregões, vê a agenda, recebe avisos de interesse, aceita leads e recebe o contato |
| Comprador | Distribuidor, atacarejo, mercado, food service, revenda | Escolhe subcategorias de interesse, assiste aos pregões, demonstra interesse em quantos itens quiser |
| Administrador | Equipe da plataforma | Aprova cadastros, modera lotes, monta a grade de pregões, acompanha leads e métricas |

## Categorias

O MVP abre só a categoria **Alimentos**, com um pregão único para ela. As subcategorias servem como etiqueta do lote e filtro de interesse do comprador, não como pregões separados.

O critério de categoria é **quem compra**, não o que o produto é: a categoria junta compradores com o mesmo interesse na mesma sala. Uma barra de chocolate é Alimentos › Bomboniere e Doces; um rolamento seria Industrial / Manutenção, quando essa categoria abrir.

| Subcategoria | Exemplos |
| --- | --- |
| Bomboniere e Doces | chocolates, balas, confeitos, pirulitos |
| Biscoitos e Snacks | biscoitos, salgadinhos, amendoins |
| Laticínios e Queijos | queijos, iogurtes, manteiga, requeijão |
| Carnes, Aves e Embutidos | cortes, frango, linguiças, frios |
| Congelados | pratos prontos, vegetais e sobremesas congeladas |
| Mercearia Seca | arroz, feijão, massas, farinhas, açúcar, óleo |
| Conservas, Molhos e Condimentos | enlatados, molhos, temperos |
| Bebidas Não Alcoólicas | sucos, refrigerantes, água, chás |
| Bebidas Alcoólicas | cervejas, vinhos, destilados |
| Padaria e Panificação | pães industrializados, bolos, misturas |
| Hortifrúti | frutas, legumes, verduras |
| Insumos e Food Service | ingredientes industriais, embalagens para food service |

Regras:

- Cada lote tem exatamente uma subcategoria, escolhida pelo vendedor e revisada na moderação.
- O comprador segue uma ou mais subcategorias.
- Quando uma subcategoria tiver volume para encher um pregão sozinha, ela ganha pregões próprios (ver grade elástica).
- Categorias futuras: Higiene, Limpeza e Cosméticos; Embalagens; Industrial / Manutenção; Matéria-prima e Química; Têxtil e Vestuário; Construção; Eletroeletrônicos.

## Cadastro e validação de empresas

Vendedores e compradores só operam com CNPJ ativo e validado. O cadastro é feito pela empresa, com um usuário responsável.

**Dados do cadastro (ambos os lados)**

| Campo | Obrigatório | Observação |
| --- | --- | --- |
| CNPJ | Sim | Consulta automática na Receita: situação ativa, razão social, CNAE, endereço |
| Razão social e nome fantasia | Sim | Preenchidos pela consulta do CNPJ |
| CNAE principal | Sim | Usado no perfil anônimo do comprador (segmento) |
| Cidade / UF | Sim | Usado no perfil anônimo e para avaliar frete |
| Porte | Sim | Informado pela empresa (faixa de faturamento ou nº de funcionários) |
| Nome do responsável | Sim | É o contato liberado no lead |
| E-mail corporativo | Sim | Confirmado por link |
| Telefone / WhatsApp | Sim | Confirmado por código |
| Papel | Sim | Vendedor ou comprador |
| Subcategorias de interesse | Sim, para comprador | Pode alterar a qualquer momento |

**Fluxo de validação**

1. A empresa informa o CNPJ e o sistema consulta a situação cadastral.
2. CNPJ inativo, baixado ou inapto bloqueia o cadastro.
3. O responsável confirma e-mail e telefone.
4. O administrador aprova a empresa. No MVP a aprovação é manual, para filtrar perfis falsos e conhecer cada participante.
5. Só depois de aprovado o vendedor pode inscrever lotes e o comprador pode demonstrar interesse. Antes disso, o comprador pode assistir aos pregões.

## Cadastro de lote

Cada lote precisa ter, no próprio card, tudo o que o comprador usa para decidir em 5 minutos. O vendedor pode cadastrar todo o seu catálogo; não há limite de lotes cadastrados.

**Dados comerciais**

| Campo | Obrigatório | Exibido no pregão |
| --- | --- | --- |
| Nome do produto | Sim | Sim |
| Subcategoria | Sim | Sim |
| Descrição | Sim | Sim, após moderação (sem marca do vendedor, telefone ou site) |
| Fotos (até 5) | Sim, ao menos 1 | Sim, sem logo do vendedor ou dados de contato |
| Preço unitário | Sim | Sim |
| Unidade de venda | Sim | Sim (caixa, fardo, palete, kg) |
| Quantidade total do lote | Sim | Sim |
| Quantidade mínima por pedido | Sim | Sim |
| Valor total do lote | Calculado | Sim (preço × quantidade; define a faixa de preço do lead) |
| Formas de pagamento | Sim | Sim (Pix, boleto, prazo, à vista) |
| Frete | Sim | Sim (CIF, FOB ou a combinar) |
| Cidade / UF de origem | Sim | Sim |
| Prazo de disponibilidade | Sim | Sim (pronta entrega ou data) |

**Dados específicos de Alimentos**

| Campo | Obrigatório | Por que importa |
| --- | --- | --- |
| Validade | Sim | Lote próximo do vencimento é comum em excedente e muda a decisão |
| Conservação | Sim | Seco, refrigerado ou congelado: define quem consegue comprar e o tipo de frete |
| Registro sanitário | Quando aplicável | SIF, SIE ou Anvisa; obrigatório para carnes e laticínios serem revendidos |
| Marca do produto | Opcional | A marca do produto pode aparecer; a identidade do vendedor não |

Estados do lote: rascunho → em moderação → aprovado → inscrito em pregão → encerrado. Lote aprovado pode ser reinscrito quantas vezes o vendedor quiser, dentro dos limites diários.

## Pregões

São 4 pregões por dia útil, 2 de manhã e 2 à tarde, cada um com 2 horas e até 20 lotes. Cada lote fica 5 minutos no palco, em 1 rodada, e os lotes sem interesse voltam numa repescagem no fim do mesmo pregão.

**Grade inicial**

| Pregão | Horário | Categoria |
| --- | --- | --- |
| Manhã 1 | 08:00–10:00 | Alimentos |
| Manhã 2 | 10:00–12:00 | Alimentos |
| Tarde 1 | 13:30–15:30 | Alimentos |
| Tarde 2 | 15:30–17:30 | Alimentos |

**Estrutura de um pregão**

| Bloco | Duração | Tempo por lote | Capacidade | Ordem |
| --- | --- | --- | --- | --- |
| Pregão principal | 100 min | 5 min | até 20 lotes | Definida na alocação (rodízio por vendedor) |
| Repescagem | 20 min | 2 min | até 10 lotes | Aleatória, só lotes sem nenhum interesse no principal |

Regras:

- Todos os compradores veem o mesmo lote ao mesmo tempo, com cronômetro regressivo.
- Antes do pregão, o comprador vê a lista dos itens: nome do produto, subcategoria, foto e preço (preço só aparece pra quem está logado; a versão pública, sem login, nunca leva preço), sem quantidade nem outras condições. Durante o pregão a ordem continua oculta, e a sala mostra o lote atual e quantos ainda faltam.
- Encerrado o tempo, o lote sai do palco e o próximo entra automaticamente.
- Se houver mais de 10 lotes sem interesse, a repescagem pega os 10 primeiros sorteados; os demais encerram.
- Ao fim do pregão ou da repescagem, o lote encerra a participação. Para voltar, o vendedor faz nova inscrição.
- Pregão com menos lotes inscritos termina mais cedo. A repescagem sempre começa logo depois do último lote do principal.
- Os parâmetros (duração, tempo por lote, capacidade, repescagem) ficam configuráveis pelo administrador, para ajustar durante a validação. No MVP, cada pregão é criado, montado e publicado manualmente pelo administrador, usando a grade acima como referência, para nenhum pregão ir ao ar vazio.

## Fila e alocação

A plataforma aloca os lotes nos pregões, e não o vendedor. No MVP quem aloca é o administrador, manualmente; as regras abaixo valem para a versão automática. A ordem é cronológica por inscrição, com rodízio entre vendedores, para que quem tem muitos lotes não trave quem tem poucos.

**Inscrição**

1. O vendedor escolhe os lotes aprovados que quer colocar em pregão e pede a inscrição.
2. Cada inscrição entra na fila da categoria, com data e hora.
3. A plataforma distribui os lotes nos próximos pregões com vaga, seguindo as regras abaixo.
4. O vendedor vê na agenda em qual pregão cada lote vai entrar, por exemplo "Chocolate ao leite 90g, lote 2.000 caixas: quinta, 10:00".
5. O vendedor pode cancelar a inscrição até o início do pregão.

**Regras de alocação**

| Regra | Valor no MVP |
| --- | --- |
| Ordem base | Cronológica por inscrição |
| Rodízio | Alterna entre vendedores: cada pregão pega o lote mais antigo de cada vendedor antes de repetir vendedor |
| Lotes do mesmo vendedor por pregão | Máximo 2, liberado na validação enquanto a base for pequena |
| Pregões por lote por dia | Máximo 2 |
| Ordem dos lotes dentro do pregão | Intercalada por vendedor e por subcategoria, evitando dois lotes iguais seguidos |
| Repescagem | Automática, sem nova inscrição |

**Grade elástica**

Se a fila de espera passar de 3 dias úteis, o administrador abre pregões extras, primeiro nos horários vazios e depois por subcategoria com volume próprio. A espera média vira um indicador de tração e de capacidade.

## Experiência do comprador

O comprador entra na sua área, vê a grade de pregões das subcategorias que segue e acompanha o pregão ao vivo, item a item. Ele pode demonstrar interesse em quantos lotes quiser.

**Área do comprador**

- Próximos pregões, com data, horário e a lista dos itens (nome do produto e subcategoria, em ordem alfabética). Preço e condições só aparecem quando o lote entra no palco.
- Pregão em andamento, com botão para entrar na sala.
- Histórico de interesses demonstrados e a situação de cada um (aguardando vendedor, vendedor vai entrar em contato, expirado).
- Gestão das subcategorias seguidas.

**Sala do pregão**

| Elemento | O que mostra |
| --- | --- |
| Card do lote atual | Fotos, nome, subcategoria, preço, unidade, quantidade, mínimo, pagamento, frete, origem, validade, conservação, registro |
| Cronômetro | Tempo restante do lote no palco |
| Contador | "Faltam N lotes neste pregão", sem revelar quais |
| Indicador de repescagem | Aviso quando o pregão entra na repescagem |
| Botão "Tenho interesse" | Registra o interesse e confirma na tela; um clique por lote |
| Campo opcional | Quantidade pretendida e observação curta para o vendedor |

Quem entra no meio do pregão vê o lote atual com o tempo restante. Lotes que já passaram não ficam disponíveis, exceto se voltarem na repescagem.

A sala não mostra quantos outros compradores estão presentes nem quantos interesses o lote recebeu. Isso pode virar um recurso de urgência depois, mas exige audiência para não parecer uma sala vazia.

## Fluxo do lead

Um lead nasce quando o comprador demonstra interesse num lote. O vendedor é avisado, vê o perfil anônimo e o preço do lead e decide se aceita. Só depois do aceite ele recebe o contato do comprador.

&#91;embedded content: fluxo do lead · interesse até contato liberado\]

1. O comprador clica em "Tenho interesse" durante o pregão ou a repescagem, com quantidade e observação opcionais.
2. O vendedor recebe o aviso por WhatsApp e e-mail: qual lote, o perfil anônimo do comprador (segmento, porte, cidade/UF) e o preço do lead pela faixa do lote.
3. O vendedor aceita o lead. Na validação o aceite é gratuito; no lançamento comercial ele desconta créditos.
4. O vendedor recebe nome do responsável e e-mail do comprador, telefone/WhatsApp, razão social e CNPJ.
5. O comprador recebe o aviso de que o vendedor responsável vai entrar em contato.
6. A negociação, o pagamento e o frete acontecem fora da plataforma.
7. Se o vendedor recusar o lead ou não aceitar em 24 horas, o lead expira sem cobrança e o comprador é avisado.

Cada interesse é um lead separado: o mesmo comprador interessado em 3 lotes de vendedores diferentes gera 3 leads, e 5 compradores interessados no mesmo lote geram 5 leads para aquele vendedor.

## Anonimato e moderação

O modelo de cobrança por lead só funciona se nenhum dos lados conseguir chegar ao outro sem passar pela plataforma. Por isso, os dois ficam anônimos até o lead ser aceito.

| O que | Antes do aceite | Depois do aceite |
| --- | --- | --- |
| Identidade do vendedor para o comprador | Oculta: sem razão social, nome fantasia, logo, site ou telefone | Continua oculta na plataforma; o vendedor se apresenta ao fazer contato |
| Identidade do comprador para o vendedor | Perfil anônimo: subcategoria de atuação (CNAE), porte, cidade/UF, nº de interesses anteriores | Nome do responsável, e-mail e telefone, mais razão social e CNPJ |
| Marca do produto | Visível | Visível |

**Moderação de lotes (manual no MVP)**

- Todo lote passa por aprovação antes de entrar em fila.
- O moderador remove ou pede correção de telefone, e-mail, site, redes sociais, razão social ou logo do vendedor em nome do produto, descrição e fotos.
- Também confere se preço, quantidade, validade e conservação são coerentes.
- Lote reprovado volta ao vendedor com o motivo.
- Vendedor que insistir em burlar o anonimato pode ser suspenso.

## Monetização

O vendedor paga pelo lead, com créditos pré-pagos, e o preço depende do valor total do lote. Na fase de validação os leads são gratuitos, mas o fluxo de aceite já é o definitivo: o vendedor vê o preço que pagaria e aceita o lead.

**Preço do lead por faixa de valor do lote (hipótese a validar)**

| Valor total do lote | Preço do lead |
| --- | --- |
| até R$ 10 mil | R$ 29 |
| R$ 10–50 mil | R$ 79 |
| R$ 50–200 mil | R$ 149 |
| acima de R$ 200 mil | R$ 249 |

A lógica é que o lead custe uma fração pequena do lucro esperado. Exemplo: lote de R$ 50 mil, margem de 20% e 1 venda a cada 7 leads dá cerca de R$ 1.400 de lucro esperado por lead; cobrar R$ 79 a R$ 149 fica abaixo de 10% disso.

**Mecanismos**

- **Créditos pré-pagos via Pix**, em pacotes com desconto progressivo. Aceitar um lead desconta o valor da faixa.
- **Prévia antes de pagar**: o vendedor vê o perfil anônimo e só paga pelo lead que quer.
- **Garantia de lead válido**: contato falso ou que não responde em 5 dias úteis devolve o crédito, após análise.
- **Créditos de boas-vindas** para vendedores novos quando a cobrança começar.
- Um mesmo lote pode gerar vários leads; cada comprador interessado é um lead.

**Fases**

| Fase | Cobrança |
| --- | --- |
| Validação (MVP) | Gratuito. O sistema registra quanto cada lead teria custado, para medir disposição a pagar |
| Lançamento comercial | Créditos pré-pagos via Pix, preços por faixa ajustados com dados da validação |

Antes de fixar os valores, conversar com 5 a 10 vendedores do nicho: "quanto você pagaria por um contato de empresa que viu seu preço e condições e quer conversar?".

## Notificações

No MVP as notificações saem por e-mail e WhatsApp. WhatsApp é o canal principal, porque o lead perde valor em poucas horas.

| Evento | Quem recebe | Canal | Conteúdo |
| --- | --- | --- | --- |
| Cadastro aprovado ou reprovado | Empresa | E-mail | Resultado e próximo passo |
| Lote aprovado ou reprovado | Vendedor | E-mail | Resultado e motivo, se reprovado |
| Lote alocado em pregão | Vendedor | E-mail | Data e horário do pregão |
| Pregão começa em 15 min | Comprador | WhatsApp | Horário e subcategorias que ele segue presentes, sem revelar lotes |
| Novo interesse no lote | Vendedor | WhatsApp + e-mail | Lote, perfil anônimo do comprador, preço do lead, link para aceitar |
| Lead perto de expirar | Vendedor | WhatsApp | Lembrete com o prazo restante |
| Lead aceito | Vendedor | Tela + e-mail | Dados de contato do comprador |
| Lead aceito | Comprador | WhatsApp + e-mail | "O vendedor responsável vai entrar em contato", com o resumo do lote |
| Lead expirado ou recusado | Comprador | E-mail | Aviso de que o vendedor não seguiu com esse lote |
| Resumo diário | Vendedor | E-mail | Lotes que passaram, interesses recebidos, leads pendentes |

## Plano de aquisição

O ponto de partida é de até 3 vendedores de alimentos já conhecidos e nenhum comprador. A prioridade é ter pregões cheios, então os vendedores vêm primeiro, mas a base de compradores precisa existir antes do primeiro pregão: vendedor sem lead na primeira semana não volta.

**Conta da capacidade com 3 vendedores**

Com o limite de 2 lotes por vendedor por pregão, 3 vendedores enchem só 6 das 20 vagas de cada pregão. Decisão: na validação o limite por vendedor fica liberado enquanto a base for pequena, mantendo a grade de 4 pregões.

**Vendedores**

1. **Concierge com os 3 conhecidos**: cadastrar o catálogo deles a partir de planilha e fotos, com meta de 30 a 40 lotes aprovados antes da estreia.
2. **Indicação**: cada vendedor ativo indica fornecedores ou parceiros com estoque excedente.
3. **Prospecção ativa**: indústrias e distribuidores de alimentos por LinkedIn e telefone, com a mensagem "anunciar é grátis, você só paga se aparecer comprador".
4. **Associações e sindicatos do setor de alimentos** na região de atuação.
5. Meta: de 3 para 10 a 15 vendedores ativos ao fim da validação.

**Compradores**

1. **Lista de espera** com página de captura, aberta 3 a 4 semanas antes da estreia. Meta: 50 empresas validadas no primeiro pregão.
2. **Prospecção por CNAE**: listas públicas de CNPJ de atacadistas de alimentos, supermercados, atacarejos e food service, abordadas por WhatsApp e e-mail.
3. **Grupos e comunidades de compradores** de atacado e varejo alimentar no WhatsApp e no LinkedIn.
4. **Anúncios** no Google e no Instagram para buscas como "lote de alimentos atacado" e "estoque excedente alimentos".
5. **Convite por pregão**: aviso no WhatsApp antes de cada sessão, com as subcategorias presentes. É o principal mecanismo de retorno.
6. Meta: 150 a 200 compradores validados ao fim da validação.

**Sequência**

| Fase | Duração | Foco | Saída esperada |
| --- | --- | --- | --- |
| Pré-lançamento | 4 semanas | Concierge dos 3 vendedores, lista de espera de compradores | 30–40 lotes aprovados, 50 compradores validados |
| Validação | 6–8 semanas | Pregões rodando, leads gratuitos, ajuste dos parâmetros | Métricas de validação atingidas |
| Lançamento comercial | Após a validação | Cobrança por lead, novas subcategorias | Primeiras receitas, grade ampliada |

## Escopo do MVP

O MVP precisa provar uma coisa: que um pregão ao vivo de alimentos gera interesses reais e que o vendedor aceita esses leads. Tudo que não serve a isso fica para depois.

**Dentro do MVP**

| Módulo | Funcionalidades |
| --- | --- |
| Cadastro de empresa | Cadastro por CNPJ com consulta automática, confirmação de e-mail e telefone, aprovação manual |
| Área do vendedor | Cadastro e edição de lotes, envio para moderação, inscrição em pregão, agenda dos lotes, lista de interesses, aceite do lead, dados do comprador após aceite |
| Área do comprador | Escolha de subcategorias, grade de próximos pregões, histórico de interesses e situação de cada um |
| Sala do pregão | Lote atual em tempo real, cronômetro, contador de lotes restantes, botão de interesse com quantidade e observação, repescagem automática |
| Motor de pregões | Grade fixa, alocação cronológica com rodízio e limites, troca automática de lote, repescagem aleatória |
| Fluxo do lead | Registro do interesse, aviso ao vendedor, prazo de aceite, liberação do contato, aviso ao comprador, expiração |
| Monetização | Preço por faixa calculado e exibido, aceite registrado como gratuito, relatório do valor que teria sido cobrado |
| Notificações | E-mail e WhatsApp nos eventos da seção Notificações |
| Painel do administrador | Aprovação de empresas, moderação de lotes, configuração da grade e dos parâmetros do pregão, visão de leads e métricas |

**Fora do MVP (próximas fases)**

- Cobrança real: compra de créditos via Pix, extrato, garantia de lead válido com estorno.
- Outras categorias além de Alimentos e pregões por subcategoria.
- Grade elástica automática (no MVP, o administrador abre pregões manualmente).
- Chat entre comprador e vendedor dentro da plataforma.
- Avaliação de vendedores e compradores.
- Aplicativo nativo; o MVP é web responsivo, usável no celular.
- Indicadores de urgência na sala (compradores presentes, interesses no lote).
- Moderação automática de imagens e textos.
- Múltiplos usuários por empresa.

**Ideia para o futuro: agente de compra**

O comprador define critérios (por exemplo: chocolate, mínimo de X caixas, validade acima de 60 dias) e a plataforma acompanha os pregões por ele, avisando ou registrando o interesse automaticamente quando um lote compatível entrar no palco. Mantém o formato relevante quando os compradores passarem a usar agentes de IA. Apenas registro, sem prioridade definida.

## Métricas de validação

A validação dá certo se compradores voltam aos pregões, os lotes geram interesse e os vendedores aceitam os leads e fecham negócio. As metas abaixo são pontos de partida, a revisar depois das primeiras 2 semanas.

| Métrica | Como medir | Meta ao fim da validação |
| --- | --- | --- |
| Compradores presentes por pregão | Compradores únicos que entraram na sala | 20 ou mais |
| Retorno de compradores | % dos compradores que assistiram a 2 ou mais pregões na semana | 40% ou mais |
| Lotes com interesse | % dos lotes do pregão principal com ao menos 1 interesse | 30% ou mais |
| Interesses por lote com interesse | Média de interesses | 2 ou mais |
| Recuperação na repescagem | % dos lotes da repescagem que receberam interesse | 10% ou mais |
| Taxa de aceite de leads | Leads aceitos ÷ leads gerados | 70% ou mais |
| Tempo até o aceite | Mediana entre interesse e aceite | Menos de 4 horas |
| Leads que viraram venda | Contato direto por WhatsApp com o vendedor 7 dias após o aceite | 1 em cada 10 ou melhor |
| Disposição a pagar | Vendedores que dizem que pagariam o preço da faixa | 60% ou mais |
| Espera na fila | Dias úteis entre inscrição e pregão | Até 3 |
| Vendedores ativos | Vendedores com lote em pregão na semana | 10 ou mais |

## Pontos em aberto

**Decididos em 15/10/2026**

| Ponto | Decisão |
| --- | --- |
| Prazo de aceite do lead | 24 horas |
| Recusa do lead | O vendedor pode recusar; o comprador é avisado |
| Contato liberado ao vendedor | Nome, e-mail, telefone/WhatsApp, razão social e CNPJ |
| Limite de lotes por vendedor por pregão | Liberado enquanto a base for pequena |
| Horários da grade | 08:00–12:00 e 13:30–17:30, como proposto |
| Aprovação de empresas | Manual para todos no início |
| Pesquisa de pós-venda | Contato direto com o vendedor por WhatsApp |
| Termos de uso e política de privacidade (LGPD) | Obrigatórios antes do lançamento |

**Pendentes**

- [ ] Regras de CNAE para apoiar a aprovação manual de compradores.
- [ ] Redação dos termos de uso e da política de privacidade.

**Próximas discussões (cada uma com planejamento próprio)**

- [ ] Nome e marca da empresa e da plataforma.
- [ ] Arquitetura do projeto web.
- [ ] Layout do site.
- [ ] Marketing.
