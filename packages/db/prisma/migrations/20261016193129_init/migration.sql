-- CreateEnum
CREATE TYPE "PapelEmpresa" AS ENUM ('comprador', 'vendedor');

-- CreateEnum
CREATE TYPE "StatusEmpresa" AS ENUM ('pendente', 'aprovada', 'recusada');

-- CreateEnum
CREATE TYPE "DisposicaoPagar" AS ENUM ('sim', 'nao', 'talvez');

-- CreateEnum
CREATE TYPE "PapelUsuario" AS ENUM ('comprador', 'admin');

-- CreateEnum
CREATE TYPE "Frete" AS ENUM ('CIF', 'FOB', 'a_combinar');

-- CreateEnum
CREATE TYPE "Conservacao" AS ENUM ('seco', 'refrigerado', 'congelado');

-- CreateEnum
CREATE TYPE "StatusLote" AS ENUM ('rascunho', 'aprovado', 'arquivado');

-- CreateEnum
CREATE TYPE "StatusPregao" AS ENUM ('rascunho', 'publicado', 'ao_vivo', 'repescagem', 'encerrado');

-- CreateEnum
CREATE TYPE "FaseSlot" AS ENUM ('principal', 'repescagem');

-- CreateEnum
CREATE TYPE "StatusInteresse" AS ENUM ('aguardando', 'aceito', 'recusado');

-- CreateEnum
CREATE TYPE "ResultadoVenda" AS ENUM ('nao_sei', 'vendeu', 'nao_vendeu', 'sem_resposta');

-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "razaoSocial" TEXT NOT NULL,
    "nomeFantasia" TEXT,
    "cnae" TEXT,
    "cnaeDescricao" TEXT,
    "cidade" TEXT NOT NULL,
    "uf" CHAR(2) NOT NULL,
    "porte" TEXT,
    "papel" "PapelEmpresa" NOT NULL,
    "status" "StatusEmpresa" NOT NULL DEFAULT 'pendente',
    "contatoNome" TEXT,
    "contatoEmail" TEXT,
    "whatsapp" TEXT,
    "disposicaoPagar" "DisposicaoPagar",
    "notasAdmin" TEXT,
    "aprovadaEm" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadaEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "empresaId" TEXT,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "whatsapp" TEXT,
    "papel" "PapelUsuario" NOT NULL DEFAULT 'comprador',
    "aceitouTermosEm" TIMESTAMP(3),
    "ultimoLogin" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodigoLogin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodigoLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subcategoria" (
    "id" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,

    CONSTRAINT "Subcategoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompradorSubcategoria" (
    "empresaId" TEXT NOT NULL,
    "subcategoriaId" TEXT NOT NULL,

    CONSTRAINT "CompradorSubcategoria_pkey" PRIMARY KEY ("empresaId","subcategoriaId")
);

-- CreateTable
CREATE TABLE "Lote" (
    "id" TEXT NOT NULL,
    "vendedorId" TEXT NOT NULL,
    "subcategoriaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "precoUnitarioCentavos" INTEGER NOT NULL,
    "unidade" TEXT NOT NULL,
    "quantidadeTotal" INTEGER NOT NULL,
    "quantidadeMinima" INTEGER NOT NULL,
    "formasPagamento" TEXT[],
    "frete" "Frete" NOT NULL,
    "cidadeOrigem" TEXT NOT NULL,
    "ufOrigem" CHAR(2) NOT NULL,
    "disponibilidade" TEXT NOT NULL,
    "validade" TIMESTAMP(3),
    "conservacao" "Conservacao",
    "registroSanitario" TEXT,
    "marca" TEXT,
    "status" "StatusLote" NOT NULL DEFAULT 'rascunho',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoteFoto" (
    "id" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,

    CONSTRAINT "LoteFoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pregao" (
    "id" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "titulo" TEXT,
    "inicio" TIMESTAMP(3) NOT NULL,
    "status" "StatusPregao" NOT NULL DEFAULT 'rascunho',
    "duracaoLoteSegundos" INTEGER NOT NULL DEFAULT 300,
    "duracaoRepescagemSegundos" INTEGER NOT NULL DEFAULT 120,
    "maxLotesRepescagem" INTEGER NOT NULL DEFAULT 10,
    "publicadoEm" TIMESTAMP(3),
    "encerradoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pregao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Slot" (
    "id" TEXT NOT NULL,
    "pregaoId" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "fase" "FaseSlot" NOT NULL,
    "ordem" INTEGER NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Slot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Interesse" (
    "id" TEXT NOT NULL,
    "pregaoId" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "empresaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "quantidade" INTEGER,
    "observacao" TEXT,
    "status" "StatusInteresse" NOT NULL DEFAULT 'aguardando',
    "precoLeadCentavos" INTEGER NOT NULL,
    "vendedorAvisadoEm" TIMESTAMP(3),
    "decididoEm" TIMESTAMP(3),
    "contatoEnviadoEm" TIMESTAMP(3),
    "resultadoVenda" "ResultadoVenda" NOT NULL DEFAULT 'nao_sei',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Interesse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PresencaSala" (
    "id" TEXT NOT NULL,
    "pregaoId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "entrouEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "saiuEm" TIMESTAMP(3),

    CONSTRAINT "PresencaSala_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_cnpj_key" ON "Empresa"("cnpj");

-- CreateIndex
CREATE INDEX "Empresa_papel_status_idx" ON "Empresa"("papel", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "CodigoLogin_email_criadoEm_idx" ON "CodigoLogin"("email", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Sessao_tokenHash_key" ON "Sessao"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_slug_key" ON "Categoria"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Subcategoria_slug_key" ON "Subcategoria"("slug");

-- CreateIndex
CREATE INDEX "Lote_vendedorId_idx" ON "Lote"("vendedorId");

-- CreateIndex
CREATE INDEX "Lote_status_subcategoriaId_idx" ON "Lote"("status", "subcategoriaId");

-- CreateIndex
CREATE UNIQUE INDEX "LoteFoto_loteId_ordem_key" ON "LoteFoto"("loteId", "ordem");

-- CreateIndex
CREATE INDEX "Pregao_status_inicio_idx" ON "Pregao"("status", "inicio");

-- CreateIndex
CREATE INDEX "Slot_pregaoId_inicio_idx" ON "Slot"("pregaoId", "inicio");

-- CreateIndex
CREATE UNIQUE INDEX "Slot_pregaoId_fase_ordem_key" ON "Slot"("pregaoId", "fase", "ordem");

-- CreateIndex
CREATE INDEX "Interesse_status_criadoEm_idx" ON "Interesse"("status", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Interesse_pregaoId_loteId_empresaId_key" ON "Interesse"("pregaoId", "loteId", "empresaId");

-- CreateIndex
CREATE INDEX "PresencaSala_pregaoId_usuarioId_idx" ON "PresencaSala"("pregaoId", "usuarioId");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subcategoria" ADD CONSTRAINT "Subcategoria_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompradorSubcategoria" ADD CONSTRAINT "CompradorSubcategoria_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompradorSubcategoria" ADD CONSTRAINT "CompradorSubcategoria_subcategoriaId_fkey" FOREIGN KEY ("subcategoriaId") REFERENCES "Subcategoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_vendedorId_fkey" FOREIGN KEY ("vendedorId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_subcategoriaId_fkey" FOREIGN KEY ("subcategoriaId") REFERENCES "Subcategoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoteFoto" ADD CONSTRAINT "LoteFoto_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pregao" ADD CONSTRAINT "Pregao_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_pregaoId_fkey" FOREIGN KEY ("pregaoId") REFERENCES "Pregao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interesse" ADD CONSTRAINT "Interesse_pregaoId_fkey" FOREIGN KEY ("pregaoId") REFERENCES "Pregao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interesse" ADD CONSTRAINT "Interesse_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "Slot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interesse" ADD CONSTRAINT "Interesse_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interesse" ADD CONSTRAINT "Interesse_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Interesse" ADD CONSTRAINT "Interesse_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PresencaSala" ADD CONSTRAINT "PresencaSala_pregaoId_fkey" FOREIGN KEY ("pregaoId") REFERENCES "Pregao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PresencaSala" ADD CONSTRAINT "PresencaSala_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
