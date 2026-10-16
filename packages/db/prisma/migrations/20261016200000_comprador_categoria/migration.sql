-- AlterTable
ALTER TABLE "Categoria" ADD COLUMN     "ordem" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CompradorCategoria" (
    "empresaId" TEXT NOT NULL,
    "categoriaId" TEXT NOT NULL,

    CONSTRAINT "CompradorCategoria_pkey" PRIMARY KEY ("empresaId","categoriaId")
);

-- AddForeignKey
ALTER TABLE "CompradorCategoria" ADD CONSTRAINT "CompradorCategoria_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompradorCategoria" ADD CONSTRAINT "CompradorCategoria_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
