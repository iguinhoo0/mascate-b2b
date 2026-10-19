/** Consulta de CNPJ na BrasilAPI (dados públicos da Receita). */

export interface DadosCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  cnae: string | null;
  cnaeDescricao: string | null;
  cidade: string;
  uf: string;
  situacao: string;
  ativa: boolean;
}

/** Mapeia a resposta da BrasilAPI. Exportado para teste. */
export function mapearBrasilApi(json: Record<string, unknown>): DadosCnpj {
  const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  const situacao = texto(json.descricao_situacao_cadastral) ?? 'DESCONHECIDA';
  const cnae = json.cnae_fiscal != null ? String(json.cnae_fiscal) : null;
  const municipio = texto(json.municipio) ?? '';
  return {
    cnpj: String(json.cnpj ?? '').replace(/\D/g, ''),
    razaoSocial: texto(json.razao_social) ?? '',
    nomeFantasia: texto(json.nome_fantasia),
    cnae,
    cnaeDescricao: texto(json.cnae_fiscal_descricao),
    // A Receita devolve o município em caixa alta.
    cidade: municipio
      .toLowerCase()
      .replace(/(^|\s)(\p{L})/gu, (_m, esp: string, l: string) => esp + l.toUpperCase())
      .replace(/\s(De|Da|Do|Das|Dos|E)\s/g, (m) => m.toLowerCase()),
    uf: (texto(json.uf) ?? '').toUpperCase(),
    situacao,
    ativa: situacao.toUpperCase() === 'ATIVA',
  };
}

export class CnpjNaoEncontradoError extends Error {}
export class ConsultaCnpjIndisponivelError extends Error {}

/** Cache de 1h: evita consultar a BrasilAPI de novo no envio do cadastro e protege contra abuso. */
const cache = new Map<string, { dados: DadosCnpj; expira: number }>();
const CACHE_MS = 3_600_000;
const CACHE_MAX = 2_000;

export async function consultarCnpj(cnpj: string): Promise<DadosCnpj> {
  const agora = Date.now();
  const emCache = cache.get(cnpj);
  if (emCache && emCache.expira > agora) return emCache.dados;
  const dados = await buscarNaBrasilApi(cnpj);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(cnpj, { dados, expira: agora + CACHE_MS });
  return dados;
}

async function buscarNaBrasilApi(cnpj: string): Promise<DadosCnpj> {
  let res: Response;
  try {
    res = await fetch(`${process.env.BRASILAPI_URL ?? 'https://brasilapi.com.br'}/api/cnpj/v1/${cnpj}`, {
      // Sem User-Agent de navegador, o WAF da BrasilAPI devolve 403 (bloqueia o UA padrão do Node).
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; MascateB2B/1.0)' },
      signal: AbortSignal.timeout(8_000),
    });
  } catch (e) {
    throw new ConsultaCnpjIndisponivelError(`fetch falhou: ${String(e)}`);
  }
  if (res.status === 404 || res.status === 400) throw new CnpjNaoEncontradoError();
  if (!res.ok) throw new ConsultaCnpjIndisponivelError(`status ${res.status}: ${await res.text().catch(() => '')}`);
  return mapearBrasilApi((await res.json()) as Record<string, unknown>);
}
