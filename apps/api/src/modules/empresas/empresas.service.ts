import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { CadastroComprador, CnpjConsultaDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { CnpjNaoEncontradoError, consultarCnpj, type DadosCnpj } from './brasilapi';

@Injectable()
export class EmpresasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  private async dadosReceita(cnpj: string): Promise<DadosCnpj> {
    try {
      return await consultarCnpj(cnpj);
    } catch (e) {
      if (e instanceof CnpjNaoEncontradoError) {
        throw new NotFoundException({ mensagem: 'CNPJ não encontrado na Receita. Confira os números.' });
      }
      throw new ServiceUnavailableException({
        mensagem: 'A consulta de CNPJ está fora do ar agora. Tente de novo em alguns minutos.',
      });
    }
  }

  /** Passo 1 do cadastro: mostra os dados da Receita antes de continuar. */
  async consultar(cnpj: string): Promise<CnpjConsultaDto> {
    const d = await this.dadosReceita(cnpj);
    const existente = await this.prisma.db.empresa.findUnique({ where: { cnpj }, select: { id: true } });
    return {
      cnpj: d.cnpj,
      razaoSocial: d.razaoSocial,
      nomeFantasia: d.nomeFantasia,
      atividadePrincipal: d.cnaeDescricao,
      cidade: d.cidade,
      uf: d.uf,
      ativa: d.ativa,
      situacao: d.situacao,
      jaCadastrado: !!existente,
    };
  }

  /**
   * Cadastro do comprador. Os dados da empresa vêm da Receita (nunca do formulário).
   * A empresa fica pendente até o admin aprovar; o código de login já é enviado.
   */
  async cadastrarComprador(dados: CadastroComprador): Promise<{ email: string }> {
    const db = this.prisma.db;
    const receita = await this.dadosReceita(dados.cnpj);
    if (!receita.ativa) {
      throw new BadRequestException({
        mensagem: `Este CNPJ está com situação ${receita.situacao.toLowerCase()} na Receita. Só aceitamos CNPJ ativo.`,
      });
    }

    const [cnpjExiste, emailExiste] = await Promise.all([
      db.empresa.findUnique({ where: { cnpj: dados.cnpj }, select: { id: true } }),
      db.usuario.findUnique({ where: { email: dados.email }, select: { id: true } }),
    ]);
    if (cnpjExiste) {
      throw new ConflictException({ mensagem: 'Este CNPJ já tem cadastro. Entre com o e-mail cadastrado.' });
    }
    if (emailExiste) {
      throw new ConflictException({
        mensagem: 'Este e-mail já tem cadastro. Use outro ou entre com ele.',
        campos: { email: ['E-mail já cadastrado'] },
      });
    }

    const categorias = await db.categoria.findMany({
      where: { id: { in: dados.categoriaIds } },
      select: { id: true },
    });
    if (categorias.length === 0) {
      throw new BadRequestException({
        mensagem: 'Escolha ao menos uma categoria.',
        campos: { categoriaIds: ['Escolha ao menos uma categoria'] },
      });
    }

    await db.empresa.create({
      data: {
        cnpj: receita.cnpj,
        razaoSocial: receita.razaoSocial,
        nomeFantasia: receita.nomeFantasia,
        cnae: receita.cnae,
        cnaeDescricao: receita.cnaeDescricao,
        cidade: receita.cidade,
        uf: receita.uf,
        porte: dados.porte,
        papel: 'comprador',
        status: 'pendente',
        contatoNome: dados.nome,
        contatoEmail: dados.email,
        whatsapp: dados.whatsapp,
        usuarios: {
          create: {
            nome: dados.nome,
            email: dados.email,
            whatsapp: dados.whatsapp,
            papel: 'comprador',
            aceitouTermosEm: new Date(),
          },
        },
        categorias: { create: categorias.map((c) => ({ categoriaId: c.id })) },
      },
    });

    await this.auth.pedirCodigo(dados.email);
    return { email: dados.email };
  }
}
