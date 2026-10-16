-- DropForeignKey
ALTER TABLE "Lote" DROP CONSTRAINT "Lote_subcategoriaId_fkey";

-- AlterTable
ALTER TABLE "Lote" ADD COLUMN     "categoriaId" TEXT NOT NULL,
ALTER COLUMN "subcategoriaId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Lote_status_categoriaId_idx" ON "Lote"("status", "categoriaId");

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_subcategoriaId_fkey" FOREIGN KEY ("subcategoriaId") REFERENCES "Subcategoria"("id") ON DELETE SET NULL ON UPDATE CASCADE;
