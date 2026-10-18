/**
 * Dados de teste: um comprador aprovado e um vendedor com 5 lotes aprovados em Alimentos e Bebidas.
 *
 *   pnpm db:teste                                  cria ou atualiza
 *   pnpm db:teste -- --email voce+comprador@gmail.com   e-mail de login do comprador
 *   pnpm db:teste -- --remover                     apaga tudo o que este script criou
 *
 * Tudo fica marcado com "[TESTE]" nas notas do admin. Vendedor não faz login no MVP:
 * ele existe para os lotes e para receber os leads (WhatsApp de teste abaixo).
 */
import { config } from 'dotenv';
import path from 'node:path';
import { criarPrismaClient } from '../src';

config({ path: path.resolve(__dirname, '../../../.env') });

const MARCA = '[TESTE]';
// CNPJs com dígitos verificadores válidos e fora da faixa de empresas reais conhecidas.
const CNPJ_COMPRADOR = '11444777000161';
const CNPJ_VENDEDOR = '45723174000110';

function argumento(nome: string) {
  const i = process.argv.indexOf(nome);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const prisma = criarPrismaClient(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  const emailComprador = (argumento('--email') ?? 'comprador.teste@mascate.dev').trim().toLowerCase();

  const adminEmails = (process.env.ADMIN_EMAIL ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (adminEmails.includes(emailComprador)) {
    throw new Error('Use um e-mail diferente dos ADMIN_EMAIL para o comprador (ex.: seu+comprador@gmail.com).');
  }

  const empresasTeste = await prisma.empresa.findMany({ where: { cnpj: { in: [CNPJ_COMPRADOR, CNPJ_VENDEDOR] } }, select: { id: true } });
  const ids = empresasTeste.map((e) => e.id);

  if (process.argv.includes('--remover')) {
    const usuarios = await prisma.usuario.findMany({ where: { empresaId: { in: ids } }, select: { id: true } });
    const uids = usuarios.map((u) => u.id);
    const lotes = await prisma.lote.findMany({ where: { vendedorId: { in: ids } }, select: { id: true } });
    const emPregao = await prisma.slot.count({ where: { loteId: { in: lotes.map((l) => l.id) } } });
    if (emPregao) {
      throw new Error('Os lotes de teste estão em algum pregão. Exclua ou desmonte esses pregões no admin antes de remover.');
    }
    await prisma.$transaction([
      prisma.interesse.deleteMany({ where: { OR: [{ empresaId: { in: ids } }, { loteId: { in: lotes.map((l) => l.id) } }] } }),
      prisma.presencaSala.deleteMany({ where: { usuarioId: { in: uids } } }),
      prisma.sessao.deleteMany({ where: { usuarioId: { in: uids } } }),
      prisma.loteFoto.deleteMany({ where: { loteId: { in: lotes.map((l) => l.id) } } }),
      prisma.lote.deleteMany({ where: { vendedorId: { in: ids } } }),
      prisma.usuario.deleteMany({ where: { id: { in: uids } } }),
      prisma.compradorCategoria.deleteMany({ where: { empresaId: { in: ids } } }),
      prisma.compradorSubcategoria.deleteMany({ where: { empresaId: { in: ids } } }),
      prisma.empresa.deleteMany({ where: { id: { in: ids } } }),
    ]);
    console.log('Dados de teste removidos.');
    await prisma.$disconnect();
    return;
  }

  const alimentos = await prisma.categoria.findUnique({ where: { slug: 'alimentos-e-bebidas' }, include: { subcategorias: true } });
  if (!alimentos) throw new Error('Rode antes `pnpm db:seed` (categorias).');
  const sub = (slug: string) => alimentos.subcategorias.find((s) => s.slug === slug)?.id ?? null;

  // Comprador aprovado
  const comprador = await prisma.empresa.upsert({
    where: { cnpj: CNPJ_COMPRADOR },
    update: { status: 'aprovada', contatoEmail: emailComprador },
    create: {
      cnpj: CNPJ_COMPRADOR,
      razaoSocial: 'COMPRADOR TESTE LTDA',
      nomeFantasia: 'Mercado Teste',
      cnaeDescricao: 'Comércio varejista de mercadorias em geral - supermercados',
      cidade: 'São José do Rio Preto',
      uf: 'SP',
      porte: '10 a 49 funcionários',
      papel: 'comprador',
      status: 'aprovada',
      aprovadaEm: new Date(),
      contatoNome: 'Comprador Teste',
      contatoEmail: emailComprador,
      whatsapp: '17999990001',
      origem: 'teste',
      notasAdmin: MARCA,
      categorias: { create: [{ categoriaId: alimentos.id }] },
    },
  });
  const existente = await prisma.usuario.findUnique({ where: { email: emailComprador } });
  if (existente && existente.empresaId !== comprador.id) {
    throw new Error(`O e-mail ${emailComprador} já pertence a outro usuário. Escolha outro com --email.`);
  }
  // Troca de e-mail entre execuções: o usuário do comprador de teste passa a usar o novo.
  await prisma.usuario.deleteMany({ where: { empresaId: comprador.id, email: { not: emailComprador } } });
  await prisma.usuario.upsert({
    where: { email: emailComprador },
    update: {},
    create: {
      empresaId: comprador.id,
      nome: 'Comprador Teste',
      email: emailComprador,
      whatsapp: '17999990001',
      papel: 'comprador',
      aceitouTermosEm: new Date(),
    },
  });

  // Vendedor (sem login)
  const vendedor = await prisma.empresa.upsert({
    where: { cnpj: CNPJ_VENDEDOR },
    update: {},
    create: {
      cnpj: CNPJ_VENDEDOR,
      razaoSocial: 'VENDEDOR TESTE ALIMENTOS LTDA',
      nomeFantasia: 'Distribuidora Teste',
      cnaeDescricao: 'Comércio atacadista de produtos alimentícios em geral',
      cidade: 'Mirassol',
      uf: 'SP',
      papel: 'vendedor',
      status: 'aprovada',
      aprovadaEm: new Date(),
      contatoNome: 'Vendedor Teste',
      contatoEmail: 'vendedor.teste@mascate.dev',
      whatsapp: '17999990002',
      disposicaoPagar: 'talvez',
      notasAdmin: `${MARCA} Vendedor fictício para testar o fluxo de leads.`,
    },
  });

  const base = {
    vendedorId: vendedor.id,
    categoriaId: alimentos.id,
    cidadeOrigem: 'Mirassol',
    ufOrigem: 'SP',
    status: 'aprovado' as const,
    conservacao: 'seco' as const,
  };
  const validade = (meses: number) => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + meses, 1));
  };
  const lotes = [
    { nome: 'Chocolate ao leite 90g (teste)', subcategoriaId: sub('bomboniere-e-doces'), descricao: 'Caixa com 20 unidades. Lote de teste.', precoUnitarioCentavos: 4590, unidade: 'Caixa 20 un.', quantidadeTotal: 300, tipoMinimo: 'quantidade' as const, quantidadeMinima: 10, formasPagamento: ['Pix', 'Boleto 28 dias'], frete: 'FOB' as const, disponibilidade: 'Pronta entrega', validade: validade(8), marca: 'Marca Teste' },
    { nome: 'Biscoito recheado 130g (teste)', subcategoriaId: sub('biscoitos-e-snacks'), descricao: 'Fardo com 40 pacotes. Lote de teste.', precoUnitarioCentavos: 5200, unidade: 'Fardo 40 un.', quantidadeTotal: 500, tipoMinimo: 'valor' as const, valorMinimoCentavos: 300000, formasPagamento: ['Pix'], frete: 'CIF' as const, disponibilidade: 'Pronta entrega', validade: validade(6) },
    { nome: 'Molho de tomate sachê 300g (teste)', subcategoriaId: sub('conservas-molhos-e-condimentos'), descricao: 'Caixa com 24 sachês. Lote de teste.', precoUnitarioCentavos: 3480, unidade: 'Caixa 24 un.', quantidadeTotal: 800, tipoMinimo: 'quantidade' as const, quantidadeMinima: 20, formasPagamento: ['Pix', 'Boleto 14 dias'], frete: 'a_combinar' as const, disponibilidade: 'Pronta entrega', validade: validade(10) },
    { nome: 'Refrigerante lata 350ml (teste)', subcategoriaId: sub('bebidas-nao-alcoolicas'), descricao: 'Fardo com 12 latas. Lote de teste.', precoUnitarioCentavos: 2390, unidade: 'Fardo 12 un.', quantidadeTotal: 1200, tipoMinimo: 'quantidade' as const, quantidadeMinima: 50, formasPagamento: ['Pix'], frete: 'FOB' as const, disponibilidade: 'Em 5 dias úteis', validade: validade(5) },
    { nome: 'Arroz branco tipo 1 5kg (teste)', subcategoriaId: sub('mercearia-seca'), descricao: 'Fardo com 6 pacotes. Lote de teste.', precoUnitarioCentavos: 12900, unidade: 'Fardo 6 un.', quantidadeTotal: 400, tipoMinimo: 'valor' as const, valorMinimoCentavos: 500000, formasPagamento: ['Pix', 'Boleto 28 dias'], frete: 'CIF' as const, disponibilidade: 'Pronta entrega', validade: validade(12) },
  ];
  for (const l of lotes) {
    const atual = await prisma.lote.findFirst({ where: { vendedorId: vendedor.id, nome: l.nome }, select: { id: true } });
    if (!atual) await prisma.lote.create({ data: { ...base, ...l } });
  }

  console.log('Dados de teste prontos:');
  console.log(`  Comprador aprovado: ${emailComprador} (entre em /login com esse e-mail)`);
  console.log('  Vendedor: VENDEDOR TESTE ALIMENTOS LTDA, WhatsApp (17) 99999-0002, com 5 lotes aprovados');
  console.log('  Monte um pregão de Alimentos e Bebidas no admin com esses lotes para testar a sala.');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
