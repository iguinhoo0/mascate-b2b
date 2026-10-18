# Ideias para discutir depois

Ideias levantadas durante a validação. **Nada aqui está decidido nem deve ser implementado** sem
virar decisão em `docs/decisoes.md`. Cada ideia traz a análise inicial para a conversa.

Contexto: hoje o modelo previsto (ver `docs/escopo.md`) é **anunciar grátis e pagar por lead aceito**,
com créditos e preço por faixa do valor do lote. No MVP os leads são gratuitos e o admin registra se o
vendedor pagaria (`disposicaoPagar`).

---

## 1. Pregão rápido (o comprador avança no próprio ritmo)

**Ideia (18/10/2026):** o comprador passa pelos itens do pregão clicando em "avançar", sem poder voltar
(quem avança está dizendo que não teve interesse). No fim, se ele não se interessou por nenhum, perguntar
se quer rever.

**A favor**
- Atende quem não pode estar no horário marcado, que deve ser a maior perda do funil (presença ~50% dos aprovados).
- Ninguém espera o cronômetro de lote que não interessa: a sessão fica curta e o comprador volta mais vezes.
- Gera um dado novo e valioso: quanto tempo cada comprador olhou cada lote e quais pulou na hora.

**Contra / riscos**
- Tira o ao vivo, que é a diferença do Mascate: a urgência (todos ao mesmo tempo, cronômetro, "piscou, passou")
  é o que faz o comprador decidir na hora e o que vendemos ao vendedor.
- Se o pregão rápido estiver sempre disponível, ninguém mais precisa entrar no horário.
- Quebra a regra atual de que interesse só vale com o lote no palco; seria outro modo de pregão, com regra própria.
- O "rever no fim" enfraquece o "nunca voltar": vale decidir se o rever mostra só os lotes pulados e por pouco tempo.

**Minha opinião:** boa ideia como **complemento, não substituto**. O formato mais seguro é uma "segunda chance"
depois que o pregão ao vivo termina: os lotes sem interesse ficam disponíveis no modo rápido por um tempo curto
(ex.: 24h) para quem não esteve na sala. Isso é uma repescagem para os ausentes, preserva o horário marcado e dá
mais leads ao vendedor. Decidir só depois de medir a presença real dos primeiros pregões.

---

## 2. Formas de ganhar dinheiro

### 2.1 Pregão exclusivo do vendedor (pregão premium)
Um pregão inteiro só com os produtos de um vendedor, vendido como pacote.

- **A favor:** é o produto de maior valor: indústria com muitas referências paradas compra uma data e uma
  campanha só para ela. Fácil de entender e de vender com preço fixo.
- **Contra:** o **anonimato** fica frágil (um pregão inteiro com o mix de uma marca entrega quem é o vendedor;
  precisaria do aceite explícito dele para isso). Para o comprador, menos variedade. Só faz sentido com base de
  compradores já formada na categoria, senão o vendedor paga e o pregão fica vazio.
- **Opinião:** a melhor das quatro para o médio prazo. Pode ser cobrada como valor fixo + leads, ou valor fixo com
  leads incluídos. Bom candidato para o primeiro "cliente âncora" de uma categoria.

### 2.2 Crédito para incluir lote no pregão
Cobrar para o lote entrar no pregão (taxa de anúncio).

- **A favor:** receita previsível, que não depende do comprador se interessar. Filtra lote ruim (quem paga para
  entrar traz preço bom).
- **Contra:** bate de frente com a promessa principal ("anunciar é grátis, só paga pelo lead quente"). Antes de
  provar que há compradores, é a barreira que mais afasta vendedor. Ele paga sem garantia de resultado.
- **Opinião:** deixaria para depois, ou só como alternativa ao pagamento por lead (o vendedor escolhe: paga para
  entrar com leads livres, ou entra grátis e paga por lead). Os créditos já previstos no escopo podem servir às duas formas.

### 2.3 Mais tempo no palco
- **A favor:** simples de implementar (a duração já é por slot).
- **Contra:** tempo extra não aumenta muito o interesse: o comprador decide em segundos se o lote serve. Lote mais
  longo também cansa a sala e atrasa os outros vendedores.
- **Opinião:** baixo valor. Melhor trocar por **posição de destaque**: abrir o pregão (os primeiros lotes pegam a
  sala cheia) ou fechar o bloco principal. Posição deve valer mais que tempo.

### 2.4 Aparecer mais uma vez no mesmo pregão
- **A favor:** fácil (é um slot a mais); funciona como uma repescagem garantida, mesmo para lote que já teve interesse.
- **Contra:** o comprador vê o mesmo item duas vezes e passa a desconfiar do pregão ("é propaganda"). Se muitos
  comprarem, o pregão fica repetitivo.
- **Opinião:** aceitável com limite (ex.: no máximo 1 ou 2 lotes "bis" por pregão) e de preferência no fim. Vale
  mais vender a **repescagem garantida** para lote sem interesse do que repetir lote que já foi bem.

### Resumo e ordem sugerida
1. **Pagamento por lead aceito** (já previsto): é o que liga o preço ao resultado; validar primeiro.
2. **Pregão exclusivo**: quando houver base de compradores numa categoria e um vendedor grande.
3. **Destaque de posição / repescagem garantida**: complemento barato depois que a sala tiver público.
4. **Taxa de inclusão**: só se o pagamento por lead não pagar a operação.

Para decidir com dados: nas conversas com vendedores da validação, além de "pagaria pelo lead?", perguntar
quanto pagaria por um pregão exclusivo e por abrir o pregão. Anotar nas notas do vendedor no admin.
