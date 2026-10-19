import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { CadastroComprador, CnpjConsultaDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { CnpjNaoEncontradoError, consultarCnpj, type DadosCnpj } from './brasilapi';

@Injectable()
export class EmpresasService {
  private readonly logger = new Logger(EmpresasService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async dadosReceita(cnpj: string): Promise<DadosCnpj> {
    try {
      return await consultarCnpj(cnpj);
    } catch (e) {
      if (e instanceof CnpjNaoEncontradoError) {
        throw new NotFoundException({ mensagem: 'CNPJ não encontrado na Receita. Confira os números.' });
      }
      this.logger.error(`Consulta de CNPJ falhou: ${String(e)}`);
      throw new ServiceUnavailableException({
        mensagem: 'A consulta de CNPJ está fora do ar agora. Tente de novo em alguns minutos.',
      });
    }
  }

  /**
   * Passo 1 do cadastro: mostra os dados da Receita antes de continuar.
   * Não diz se o CNPJ já está no Mascate: isso revelaria quem é vendedor.
   */
  async consultar(cnpj: string): Promise<CnpjConsultaDto> {
    const d = await this.dadosReceita(cnpj);
    return {
      cnpj: d.cnpj,
      razaoSocial: d.razaoSocial,
      nomeFantasia: d.nomeFantasia,
      atividadePrincipal: d.cnaeDescricao,
      cidade: d.cidade,
      uf: d.uf,
      ativa: d.ativa,
      situacao: d.situacao,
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

    const [cnpjExiste, emailExiste] = await Promise.all([
      db.empresa.findUnique({ where: { cnpj: dados.cnpj }, select: { id: true } }),
      db.usuario.findUnique({ where: { email: dados.email }, select: { id: true } }),
    ]);
    // Resposta igual com ou sem cadastro anterior: não revela e-mails nem CNPJs que já estão no Mascate.
    // E-mail já cadastrado recebe um código de login (é o dono dele que vai ler).
    if (cnpjExiste || emailExiste) {
      this.logger.warn(`Cadastro repetido ignorado (${cnpjExiste ? 'CNPJ' : ''}${cnpjExiste && emailExiste ? ' e ' : ''}${emailExiste ? 'e-mail' : ''} já existente).`);
      if (emailExiste) await this.enviarCodigoSemErro(dados.email);
      return { email: dados.email };
    }

    // Convite de outro comprador: só vale se o código existe; a origem vira convite-<código>.
    const indicador = dados.convite
      ? await db.empresa.findUnique({ where: { codigoConvite: dados.convite.toUpperCase() }, select: { id: true } })
      : null;
    const origem = indicador ? `convite-${dados.convite!.toLowerCase()}` : (dados.origem ?? null);

    await db.empresa.create({
      data: {
        origem,
        indicadoPorId: indicador?.id ?? null,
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

    await this.enviarCodigoSemErro(dados.email);
    return { email: dados.email };
  }

  /** O limite de envios não pode virar sinal de que o e-mail já existia. */
  private async enviarCodigoSemErro(email: string) {
    try {
      await this.auth.pedirCodigo(email);
    } catch (e) {
      if (!(e instanceof HttpException)) throw e;
    }
  }
}
