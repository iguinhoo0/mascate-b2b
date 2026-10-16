import { config } from 'dotenv';
import path from 'node:path';

// Importado antes de tudo no main.ts: decorators leem process.env na importação.
// Em dev o .env fica na raiz do monorepo; no Railway as variáveis vêm do ambiente.
config({ path: path.resolve(__dirname, '../../../.env') });
