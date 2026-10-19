import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MAX_FOTOS_LOTE, alertasAnonimato, type CategoriaComSubDto, type LoteAdminDto, type LoteEntrada } from '@mascate/shared';
import sharp from 'sharp';
import { PrismaService } from '../../prisma/prisma.service';
import { ArmazenamentoService } from '../arquivos/armazenamento.service';
import { CACHE_PROXIMOS, CachePublicoService } from '../cache/cache-publico.service';
import { paraLoteAdminDto, selectLoteAdmin, textoParaValidade } from './lotes.mapper';

@Injectable()
export class LotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly armazenamento: ArmazenamentoService,
    private readonly cache: CachePublicoService,
  ) {}

  async listar(status?: LoteAdminDto['status']): Promise<LoteAdminDto[]> {
    const lotes = await this.prisma.db.lote.findMany({
      where: status ? { status } : { status: { not: 'arquivado' } },
      orderBy: { criadoEm: 'desc' },
      select: selectLoteAdmin,
    });
    return lotes.map(paraLoteAdminDto);
  }

  async obter(id: string): Promise<LoteAdminDto> {
    const lote = await this.prisma.db.lote.findUnique({ where: { id }, select: selectLoteAdmin });
    if (!lote) throw new NotFoundException({ mensagem: 'Lote não encontrado.' });
    return paraLoteAdminDto(lote);
  }

  /** Copia um lote (inclusive fotos) como rascunho novo, pra agilizar a criação de lotes parecidos. */
  async duplicar(id: string): Promise<LoteAdminDto> {
    const original = await this.prisma.db.lote.findUnique({
      where: { id },
      select: {
        vendedorId: true,
        categoriaId: true,
        subcategoriaId: true,
        nome: true,
        marca: true,
        descricao: true,
        precoUnitarioCentavos: true,
        unidade: true,
        quantidadeTotal: true,
        tipoMinimo: true,
        quantidadeMinima: true,
        valorMinimoCentavos: true,
        formasPagamento: true,
        frete: true,
        cidadeOrigem: true,
        ufOrigem: true,
        disponibilidade: true,
        validade: true,
        conservacao: true,
        registroSanitario: true,
        fotos: { select: { url: true, ordem: true }, orderBy: { ordem: 'asc' } },
      },
    });
    if (!original) throw new NotFoundException({ mensagem: 'Lote não encontrado.' });
    const { fotos, ...dados } = original;
    const copia = await this.prisma.db.lote.create({
      data: {
        ...dados,
        nome: `${dados.nome} (cópia)`,
        status: 'rascunho',
        fotos: { create: fotos.map((f) => ({ url: f.url, ordem: f.ordem })) },
      },
      select: selectLoteAdmin,
    });
    return paraLoteAdminDto(copia);
  }

  async categorias(): Promise<CategoriaComSubDto[]> {
    return this.prisma.db.categoria.findMany({
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
      select: { id: true, nome: true, ativa: true, subcategorias: { select: { id: true, nome: true }, orderBy: { nome: 'asc' } } },
    });
  }

  /** Confere vendedor, categoria e anonimato antes de gravar. */
  private async validar(dados: LoteEntrada, confirmarAnonimato: boolean) {
    const db = this.prisma.db;
    const vendedor = await db.empresa.findUnique({
      where: { id: dados.vendedorId },
      select: { papel: true, razaoSocial: true, nomeFantasia: true },
    });
    if (!vendedor || vendedor.papel !== 'vendedor') {
      throw new BadRequestException({ mensagem: 'Vendedor inválido.', campos: { vendedorId: ['Escolha o vendedor'] } });
    }
    if (dados.subcategoriaId) {
      const sub = await db.subcategoria.findUnique({ where: { id: dados.subcategoriaId }, select: { categoriaId: true } });
      if (!sub || sub.categoriaId !== dados.categoriaId) {
        throw new BadRequestException({ mensagem: 'A subcategoria não é desta categoria.', campos: { subcategoriaId: ['Subcategoria inválida'] } });
      }
    }
    if (dados.status === 'aprovado' && !confirmarAnonimato) {
      const alertas = alertasAnonimato(`${dados.nome}\n${dados.descricao}\n${dados.marca ?? ''}`, [
        vendedor.razaoSocial,
        vendedor.nomeFantasia,
      ]);
      if (alertas.length) {
        throw new BadRequestException({
          mensagem: `Possível quebra de anonimato (${alertas.join(', ')}). Revise o texto ou confirme que conferiu.`,
          campos: { anonimato: alertas },
        });
      }
    }
  }

  private dadosGravacao(dados: LoteEntrada) {
    return {
      ...dados,
      subcategoriaId: dados.subcategoriaId || null,
      marca: dados.marca || null,
      registroSanitario: dados.registroSanitario || null,
      conservacao: dados.conservacao ?? null,
      validade: textoParaValidade(dados.validade),
    };
  }

  async criar(dados: LoteEntrada, confirmarAnonimato = false): Promise<LoteAdminDto> {
    await this.validar(dados, confirmarAnonimato);
    const lote = await this.prisma.db.lote.create({ data: this.dadosGravacao(dados), select: selectLoteAdmin });
    return paraLoteAdminDto(lote);
  }

  async atualizar(id: string, dados: LoteEntrada, confirmarAnonimato = false): Promise<LoteAdminDto> {
    await this.obter(id);
    await this.validar(dados, confirmarAnonimato);
    const lote = await this.prisma.db.lote.update({ where: { id }, data: this.dadosGravacao(dados), select: selectLoteAdmin });
    // O nome do lote aparece na lista pública dos pregões publicados.
    this.cache.invalidar(CACHE_PROXIMOS);
    return paraLoteAdminDto(lote);
  }

  async adicionarFoto(id: string, arquivo: { buffer: Buffer; mimetype: string }): Promise<LoteAdminDto> {
    const lote = await this.obter(id);
    if (lote.fotos.length >= MAX_FOTOS_LOTE) {
      throw new BadRequestException({ mensagem: `Cada lote aceita até ${MAX_FOTOS_LOTE} fotos.` });
    }
    const imagem = await prepararFoto(arquivo.buffer);
    const url = await this.armazenamento.salvarImagem(`lotes/${id}`, imagem, 'image/webp');
    const ordem = Math.max(0, ...lote.fotos.map((f) => f.ordem)) + 1;
    await this.prisma.db.loteFoto.create({ data: { loteId: id, url, ordem } });
    return this.obter(id);
  }

  async removerFoto(id: string, fotoId: string): Promise<LoteAdminDto> {
    const foto = await this.prisma.db.loteFoto.findFirst({ where: { id: fotoId, loteId: id } });
    if (!foto) throw new NotFoundException({ mensagem: 'Foto não encontrada.' });
    await this.prisma.db.loteFoto.delete({ where: { id: fotoId } });
    await this.armazenamento.remover(foto.url);
    return this.obter(id);
  }
}

/**
 * Reprocessa a foto: confere que é imagem de verdade, aplica a rotação do EXIF,
 * reduz para no máximo 1600px e grava em WEBP SEM metadados (o EXIF pode ter GPS
 * e o aparelho do vendedor, o que quebraria o anonimato).
 */
export async function prepararFoto(entrada: Buffer): Promise<Buffer> {
  try {
    return await sharp(entrada, { failOn: 'error', limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new BadRequestException({ mensagem: 'O arquivo não é uma imagem válida. Use JPG, PNG ou WEBP.' });
  }
}
