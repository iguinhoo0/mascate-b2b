import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AtualizarEmpresa, CadastroVendedor, ContagemAdminDto, EmpresaAdminDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { EmpresasService } from './empresas.service';

const selectAdmin = {
  id: true,
  cnpj: true,
  razaoSocial: true,
  nomeFantasia: true,
  cnaeDescricao: true,
  cidade: true,
  uf: true,
  porte: true,
  papel: true,
  status: true,
  contatoNome: true,
  contatoEmail: true,
  whatsapp: true,
  disposicaoPagar: true,
  notasAdmin: true,
  origem: true,
  indicadoPor: { select: { razaoSocial: true, nomeFantasia: true } },
  criadaEm: true,
  aprovadaEm: true,
  categorias: { select: { categoria: { select: { nome: true, ordem: true } } } },
  usuarios: { select: { ultimoLogin: true } },
  _count: { select: { lotes: true } },
} as const;

type EmpresaSelecionada = {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  cnaeDescricao: string | null;
  cidade: string;
  uf: string;
  porte: string | null;
  papel: 'comprador' | 'vendedor';
  status: 'pendente' | 'aprovada' | 'recusada';
  contatoNome: string | null;
  contatoEmail: string | null;
  whatsapp: string | null;
  disposicaoPagar: 'sim' | 'nao' | 'talvez' | null;
  notasAdmin: string | null;
  criadaEm: Date;
  aprovadaEm: Date | null;
  categorias: { categoria: { nome: string; ordem: number } }[];
  usuarios: { ultimoLogin: Date | null }[];
  _count: { lotes: number };
  origem: string | null;
  indicadoPor: { razaoSocial: string; nomeFantasia: string | null } | null;
};

export function paraEmpresaAdminDto(e: EmpresaSelecionada): EmpresaAdminDto {
  const logins = e.usuarios.map((u) => u.ultimoLogin?.getTime() ?? 0).filter(Boolean);
  return {
    id: e.id,
    cnpj: e.cnpj,
    razaoSocial: e.razaoSocial,
    nomeFantasia: e.nomeFantasia,
    atividadePrincipal: e.cnaeDescricao,
    cidade: e.cidade,
    uf: e.uf,
    porte: e.porte,
    papel: e.papel,
    status: e.status,
    contatoNome: e.contatoNome,
    contatoEmail: e.contatoEmail,
    whatsapp: e.whatsapp,
    disposicaoPagar: e.disposicaoPagar,
    notasAdmin: e.notasAdmin,
    categorias: [...e.categorias].sort((a, b) => a.categoria.ordem - b.categoria.ordem).map((c) => c.categoria.nome),
    criadaEm: e.criadaEm.toISOString(),
    aprovadaEm: e.aprovadaEm?.toISOString() ?? null,
    ultimoLogin: logins.length ? new Date(Math.max(...logins)).toISOString() : null,
    lotes: e._count.lotes,
    origem: e.origem,
    indicadoPor: e.indicadoPor ? (e.indicadoPor.nomeFantasia ?? e.indicadoPor.razaoSocial) : null,
  };
}

@Injectable()
export class AdminEmpresasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly empresas: EmpresasService,
  ) {}

  async listar(papel: 'comprador' | 'vendedor'): Promise<EmpresaAdminDto[]> {
    const lista = await this.prisma.db.empresa.findMany({
      where: { papel },
      // Pendentes primeiro, depois as mais recentes.
      orderBy: [{ status: 'asc' }, { criadaEm: 'desc' }],
      select: selectAdmin,
    });
    return lista.map(paraEmpresaAdminDto);
  }

  async contagem(): Promise<ContagemAdminDto> {
    const db = this.prisma.db;
    const [compradoresPendentes, interessesAguardando] = await Promise.all([
      db.empresa.count({ where: { papel: 'comprador', status: 'pendente' } }),
      db.interesse.count({ where: { status: 'aguardando' } }),
    ]);
    return { compradoresPendentes, interessesAguardando };
  }

  async cadastrarVendedor(dados: CadastroVendedor): Promise<EmpresaAdminDto> {
    const db = this.prisma.db;
    if (await db.empresa.findUnique({ where: { cnpj: dados.cnpj }, select: { id: true } })) {
      throw new ConflictException({ mensagem: 'Este CNPJ já está cadastrado.', campos: { cnpj: ['CNPJ já cadastrado'] } });
    }
    const receita = await this.empresas.dadosReceita(dados.cnpj);
    const criada = await db.empresa.create({
      data: {
        cnpj: receita.cnpj || dados.cnpj,
        razaoSocial: receita.razaoSocial,
        nomeFantasia: receita.nomeFantasia,
        cnae: receita.cnae,
        cnaeDescricao: receita.cnaeDescricao,
        cidade: receita.cidade,
        uf: receita.uf,
        papel: 'vendedor',
        // Vendedor é cadastrado pelo próprio admin: já nasce aprovado.
        status: 'aprovada',
        aprovadaEm: new Date(),
        contatoNome: dados.contatoNome,
        contatoEmail: dados.contatoEmail || null,
        whatsapp: dados.whatsapp,
        disposicaoPagar: dados.disposicaoPagar ?? null,
        notasAdmin: dados.notasAdmin || null,
      },
      select: selectAdmin,
    });
    return paraEmpresaAdminDto(criada);
  }

  async atualizar(id: string, dados: AtualizarEmpresa): Promise<EmpresaAdminDto> {
    const db = this.prisma.db;
    const atual = await db.empresa.findUnique({ where: { id }, select: { status: true } });
    if (!atual) throw new NotFoundException({ mensagem: 'Empresa não encontrada.' });

    const { contatoEmail, ...resto } = dados;
    const atualizada = await db.empresa.update({
      where: { id },
      data: {
        ...resto,
        ...(contatoEmail !== undefined ? { contatoEmail: contatoEmail || null } : {}),
        ...(dados.status === 'aprovada' && atual.status !== 'aprovada' ? { aprovadaEm: new Date() } : {}),
        ...(dados.status && dados.status !== 'aprovada' ? { aprovadaEm: null } : {}),
      },
      select: selectAdmin,
    });
    // Recusou: derruba as sessões abertas dessa empresa.
    if (dados.status === 'recusada') {
      await db.sessao.deleteMany({ where: { usuario: { empresaId: id } } });
    }
    return paraEmpresaAdminDto(atualizada);
  }
}
