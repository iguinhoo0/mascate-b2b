-- CreateEnum
CREATE TYPE "TipoMinimo" AS ENUM ('quantidade', 'valor');

-- AlterTable
ALTER TABLE "Lote" ADD COLUMN     "tipoMinimo" "TipoMinimo" NOT NULL DEFAULT 'quantidade',
ADD COLUMN     "valorMinimoCentavos" INTEGER,
ALTER COLUMN "quantidadeMinima" DROP NOT NULL;
