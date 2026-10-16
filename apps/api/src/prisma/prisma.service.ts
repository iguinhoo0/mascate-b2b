import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { criarPrismaClient, PrismaClient } from '@mascate/db';

/**
 * Acesso ao banco. A conexão é aberta sob demanda, para o Neon poder
 * hibernar fora dos horários de pregão.
 */
@Injectable()
export class PrismaService implements OnModuleDestroy {
  private _client?: PrismaClient;

  get db(): PrismaClient {
    this._client ??= criarPrismaClient();
    return this._client;
  }

  async onModuleDestroy() {
    await this._client?.$disconnect();
  }
}
