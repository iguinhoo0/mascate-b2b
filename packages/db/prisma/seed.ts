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

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail) {
    await prisma.usuario.upsert({
      where: { email: adminEmail },
      update: { papel: 'admin' },
      create: { email: adminEmail, nome: process.env.ADMIN_NOME ?? 'Admin', papel: 'admin' },
    });
    console.log(`Admin pronto: ${adminEmail}`);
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
