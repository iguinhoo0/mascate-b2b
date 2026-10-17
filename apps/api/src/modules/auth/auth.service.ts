import { BadRequestException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { UsuarioSessaoDto } from '@mascate/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { segredoSessao } from '../../common/env';
import { EmailService } from './email.service';
import {
  LIMITES_LOGIN,
  codigoConfere,
  papelEfetivo,
  gerarCodigo,
  gerarTokenSessao,
  hashCodigo,
  hashToken,
  situacaoCodigo,
  verificarLimiteEnvio,
} from './auth.rules';

const ERRO_CODIGO = 'Código inválido ou expirado. Peça um novo código.';

export type UsuarioDaSessao = {
  id: string;
  nome: string;
  email: string;
  papel: 'comprador' | 'admin';
  empresaId: string | null;
  empresa: {
    razaoSocial: string;
    nomeFantasia: string | null;
    status: 'pendente' | 'aprovada' | 'recusada';
    categorias: { categoriaId: string }[];
  } | null;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
  ) {}

  /**
   * Gera e envia o código. A resposta é a mesma exista ou não o e-mail,
   * para não revelar quem tem cadastro.
   */
  async pedirCodigo(emailBruto: string, agora = new Date()): Promise<void> {
    const email = emailBruto.trim().toLowerCase();
    const db = this.prisma.db;

    const envios = await db.codigoLogin.findMany({
      where: { email, criadoEm: { gt: new Date(agora.getTime() - 86_400_000) } },
      select: { criadoEm: true, tentativas: true },
    });
    const limite = verificarLimiteEnvio(
      envios.map((e) => ({ criadoEm: e.criadoEm, queimado: e.tentativas >= LIMITES_LOGIN.maxTentativasPorCodigo })),
      agora,
    );
    if (!limite.ok) {
      throw new HttpException(
        { mensagem: 'Aguarde para pedir outro código.', aguardarSegundos: limite.aguardarSegundos },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const usuario = await db.usuario.findUnique({ where: { email }, select: { id: true } });
    const codigo = gerarCodigo();
    await db.codigoLogin.create({
      data: {
        email,
        // Sem usuário, grava um hash que nunca vai conferir: mantém o limite igual para todos.
        codigoHash: hashCodigo(email, usuario ? codigo : gerarTokenSessao(), segredoSessao()),
        expiraEm: new Date(agora.getTime() + LIMITES_LOGIN.validadeCodigoMinutos * 60_000),
      },
    });
    // Não espera o Resend: o tempo de resposta não pode revelar se o e-mail existe.
    if (usuario) {
      this.email.enviarCodigo(email, codigo).catch((e) => this.logger.error(`Falha ao enviar código: ${String(e)}`));
    }
  }

  /** Confere o código e cria a sessão. Devolve o token (vai para o cookie) e o usuário. */
  async entrar(emailBruto: string, codigo: string, agora = new Date()) {
    const email = emailBruto.trim().toLowerCase();
    const db = this.prisma.db;

    const registro = await db.codigoLogin.findFirst({
      where: { email },
      orderBy: { criadoEm: 'desc' },
    });
    if (!registro || situacaoCodigo(registro, agora) !== 'utilizavel') {
      throw new BadRequestException({ mensagem: ERRO_CODIGO });
    }

    if (!codigoConfere(registro.codigoHash, hashCodigo(email, codigo, segredoSessao()))) {
      const tentativas = registro.tentativas + 1;
      await db.codigoLogin.update({ where: { id: registro.id }, data: { tentativas } });
      const restantes = LIMITES_LOGIN.maxTentativasPorCodigo - tentativas;
      throw new BadRequestException({
        mensagem: restantes > 0 ? `Código incorreto. Você tem mais ${restantes} tentativa(s).` : ERRO_CODIGO,
      });
    }

    const usuario = await db.usuario.findUnique({ where: { email }, select: { id: true, papel: true } });
    if (!usuario) throw new BadRequestException({ mensagem: ERRO_CODIGO });

    const token = gerarTokenSessao();
    const dias =
      papelEfetivo(usuario.papel, email, process.env.ADMIN_EMAIL) === 'admin'
        ? LIMITES_LOGIN.sessaoDiasAdmin
        : LIMITES_LOGIN.sessaoDiasComprador;
    const expiraEm = new Date(agora.getTime() + dias * 86_400_000);
    await db.$transaction([
      db.codigoLogin.update({ where: { id: registro.id }, data: { usadoEm: agora } }),
      db.usuario.update({ where: { id: usuario.id }, data: { ultimoLogin: agora } }),
      db.sessao.create({ data: { usuarioId: usuario.id, tokenHash: hashToken(token), expiraEm } }),
    ]);

    const sessao = await this.usuarioPorToken(token, agora);
    return { token, expiraEm, usuario: sessao! };
  }

  async usuarioPorToken(token: string, agora = new Date()): Promise<UsuarioDaSessao | null> {
    const sessao = await this.prisma.db.sessao.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        expiraEm: true,
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            papel: true,
            empresaId: true,
            empresa: {
              select: { razaoSocial: true, nomeFantasia: true, status: true, categorias: { select: { categoriaId: true } } },
            },
          },
        },
      },
    });
    if (!sessao || sessao.expiraEm.getTime() <= agora.getTime()) return null;
    const u = sessao.usuario;
    return { ...u, papel: papelEfetivo(u.papel, u.email, process.env.ADMIN_EMAIL) };
  }

  async sair(token: string): Promise<void> {
    await this.prisma.db.sessao.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  static paraDto(u: UsuarioDaSessao): UsuarioSessaoDto {
    return {
      nome: u.nome,
      email: u.email,
      papel: u.papel,
      empresa: u.empresa && {
        razaoSocial: u.empresa.razaoSocial,
        nomeFantasia: u.empresa.nomeFantasia,
        status: u.empresa.status,
        categoriaIds: u.empresa.categorias.map((c) => c.categoriaId),
      },
    };
  }
}
