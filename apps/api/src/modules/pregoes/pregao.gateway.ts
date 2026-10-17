import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { emProducao } from '../../common/env';
import { AuthService } from '../auth/auth.service';
import { COOKIE_SESSAO } from '../auth/cookie';

const MAX_CONEXOES_POR_IP = 6;

function lerCookie(cabecalho: string | undefined, nome: string): string | undefined {
  for (const parte of (cabecalho ?? '').split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nome) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return undefined;
}

/**
 * Tempo real do pregão. Os eventos só avisam que algo mudou; o cliente busca o
 * estado na API (o estado vem sempre do banco).
 *  - slot:changed  { pregaoId }  → entrou outro lote no palco
 *  - phase:changed { pregaoId, status } → ao vivo, repescagem, encerrado
 * Só aceita conexão com sessão válida (comprador não recusado ou admin).
 */
@WebSocketGateway({
  namespace: '/pregao',
  cors: { origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true },
})
export class PregaoGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(PregaoGateway.name);
  private readonly porIp = new Map<string, number>();
  @WebSocketServer() servidor: Server;

  constructor(private readonly auth: AuthService) {}

  static sala(pregaoId: string) {
    return `pregao:${pregaoId}`;
  }

  private ip(socket: Socket) {
    const encaminhado = socket.handshake.headers['x-forwarded-for'];
    const primeiro = (Array.isArray(encaminhado) ? encaminhado[0] : encaminhado)?.split(',')[0]?.trim();
    return (emProducao() && primeiro) || socket.handshake.address;
  }

  async handleConnection(socket: Socket) {
    const ip = this.ip(socket);
    const n = (this.porIp.get(ip) ?? 0) + 1;
    this.porIp.set(ip, n);
    socket.data.ip = ip;
    if (n > MAX_CONEXOES_POR_IP) return socket.disconnect(true);

    const token = lerCookie(socket.handshake.headers.cookie, COOKIE_SESSAO);
    const usuario = token ? await this.auth.usuarioPorToken(token).catch(() => null) : null;
    if (!usuario || usuario.empresa?.status === 'recusada') return socket.disconnect(true);
    socket.data.usuarioId = usuario.id;
  }

  handleDisconnect(socket: Socket) {
    const ip = socket.data.ip as string | undefined;
    if (!ip) return;
    const n = (this.porIp.get(ip) ?? 1) - 1;
    if (n <= 0) this.porIp.delete(ip);
    else this.porIp.set(ip, n);
  }

  @SubscribeMessage('entrar')
  async entrar(@ConnectedSocket() socket: Socket, @MessageBody() pregaoId: unknown) {
    if (!socket.data.usuarioId || typeof pregaoId !== 'string' || !/^[a-z0-9]{10,40}$/.test(pregaoId)) return { ok: false };
    // Uma sala por conexão.
    for (const sala of socket.rooms) if (sala.startsWith('pregao:')) await socket.leave(sala);
    await socket.join(PregaoGateway.sala(pregaoId));
    return { ok: true };
  }

  slotMudou(pregaoId: string) {
    this.servidor?.to(PregaoGateway.sala(pregaoId)).emit('slot:changed', { pregaoId });
  }

  faseMudou(pregaoId: string, status: string) {
    this.logger.log(`Pregão ${pregaoId}: ${status}`);
    this.servidor?.to(PregaoGateway.sala(pregaoId)).emit('phase:changed', { pregaoId, status });
  }
}
