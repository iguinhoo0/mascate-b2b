import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

/**
 * Tempo real do pregão. Os eventos só avisam que algo mudou; o cliente busca o
 * estado na API (o estado vem sempre do banco).
 *  - slot:changed  { pregaoId }  → entrou outro lote no palco
 *  - phase:changed { pregaoId, status } → ao vivo, repescagem, encerrado
 */
@WebSocketGateway({
  namespace: '/pregao',
  cors: { origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true },
})
export class PregaoGateway {
  private readonly logger = new Logger(PregaoGateway.name);
  @WebSocketServer() servidor: Server;

  static sala(pregaoId: string) {
    return `pregao:${pregaoId}`;
  }

  @SubscribeMessage('entrar')
  async entrar(@ConnectedSocket() socket: Socket, @MessageBody() pregaoId: string) {
    if (typeof pregaoId !== 'string' || !pregaoId) return { ok: false };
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
