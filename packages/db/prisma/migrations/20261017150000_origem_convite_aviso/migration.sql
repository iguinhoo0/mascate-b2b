-- AlterTable
ALTER TABLE "Empresa" ADD COLUMN     "codigoConvite" TEXT,
ADD COLUMN     "indicadoPorId" TEXT,
ADD COLUMN     "origem" TEXT;

-- CreateTable
CREATE TABLE "AvisoCategoria" (
    "id" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "nome" TEXT,
    "whatsapp" TEXT NOT NULL,
    "origem" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AvisoCategoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_codigoConvite_key" ON "Empresa"("codigoConvite");

-- CreateIndex
CREATE UNIQUE INDEX "AvisoCategoria_cnpj_categoriaId_key" ON "AvisoCategoria"("cnpj", "categoriaId");

-- AddForeignKey
ALTER TABLE "Empresa" ADD CONSTRAINT "Empresa_indicadoPorId_fkey" FOREIGN KEY ("indicadoPorId") REFERENCES "Empresa"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvisoCategoria" ADD CONSTRAINT "AvisoCategoria_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE CASCADE ON UPDATE CASCADE;
