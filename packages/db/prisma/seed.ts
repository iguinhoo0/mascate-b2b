import { config } from 'dotenv';
import path from 'node:path';
import { CATEGORIAS } from '@mascate/shared';
import { criarPrismaClient } from '../src';

config({ path: path.resolve(__dirname, '../../../.env') });

async function main() {
  const prisma = criarPrismaClient(process.env.DIRECT_URL ?? process.env.DATABASE_URL);

  for (const [ordem, cat] of CATEGORIAS.entries()) {
    const categoria = await prisma.categoria.upsert({
      where: { slug: cat.slug },
      update: { nome: cat.nome, ordem },
      create: { slug: cat.slug, nome: cat.nome, ativa: cat.ativa, ordem },
    });
    for (const sub of cat.subcategorias) {
      await prisma.subcategoria.upsert({
        where: { slug: sub.slug },
        update: { nome: sub.nome, categoriaId: categoria.id },
        create: { slug: sub.slug, nome: sub.nome, categoriaId: categoria.id },
      });
    }
  }

  const adminEmails = (process.env.ADMIN_EMAIL ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  const adminNomes = (process.env.ADMIN_NOME ?? '').split(',').map((n) => n.trim());
  if (adminEmails.length) {
    for (const [i, email] of adminEmails.entries()) {
      await prisma.usuario.upsert({
        where: { email },
        update: { papel: 'admin' },
        create: { email, nome: adminNomes[i] || 'Admin', papel: 'admin' },
      });
      console.log(`Admin pronto: ${email}`);
    }
  } else {
    console.warn('ADMIN_EMAIL não definido: admin não foi criado.');
  }

  await prisma.$disconnect();
  console.log('Seed concluído.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
