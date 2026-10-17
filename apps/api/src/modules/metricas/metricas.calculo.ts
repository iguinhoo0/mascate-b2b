import {
  formatarDuracao,
  formatarPct,
  mediana,
  razao,
  situacaoMeta,
  type MetricaDto,
  type PregaoMetricaDto,
} from '@mascate/shared';
import type { OrigemMetricaDto } from '@mascate/shared';

/** Dados brutos lidos do banco para o período. Cálculo separado para ser testado sem banco. */
export interface DadosMetricas {
  pregoes: {
    id: string;
    inicio: Date;
    categoria: string;
    presentes: string[]; // usuarioIds distintos
    slots: { fase: 'principal' | 'repescagem'; interesses: number; aceitos: number; vendedorId: string }[];
  }[];
  /** Presenças da última semana (usuarioId → pregões distintos). */
  presencasSemana: Map<string, Set<string>>;
  interesses: { status: 'aguardando' | 'aceito' | 'recusado'; criadoEm: Date; decididoEm: Date | null; resultadoVenda: string }[];
  vendedores: { disposicaoPagar: 'sim' | 'nao' | 'talvez' | null }[];
  compradores: { aprovados: number; pendentes: number };
  vendedoresAtivosSemana: number;
}

const int = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

export function calcularMetricas(d: DadosMetricas): { metricas: MetricaDto[]; pregoes: PregaoMetricaDto[] } {
  const encerrados = d.pregoes;
  const mediaPresentes = encerrados.length ? encerrados.reduce((s, p) => s + p.presentes.length, 0) / encerrados.length : null;

  const freq = [...d.presencasSemana.values()];
  const retorno = razao(freq.filter((s) => s.size >= 2).length, freq.length);

  const principais = encerrados.flatMap((p) => p.slots.filter((s) => s.fase === 'principal'));
  const repescagem = encerrados.flatMap((p) => p.slots.filter((s) => s.fase === 'repescagem'));
  const comInteresse = principais.filter((s) => s.interesses > 0);
  const lotesComInteresse = razao(comInteresse.length, principais.length);
  const interessesPorLote = comInteresse.length ? comInteresse.reduce((s, x) => s + x.interesses, 0) / comInteresse.length : null;
  const recuperacao = razao(repescagem.filter((s) => s.interesses > 0).length, repescagem.length);

  const decididos = d.interesses.filter((i) => i.status !== 'aguardando' && i.decididoEm);
  const aceitos = d.interesses.filter((i) => i.status === 'aceito');
  const taxaAceite = razao(aceitos.length, decididos.length);
  const tempoAceite = mediana(decididos.map((i) => i.decididoEm!.getTime() - i.criadoEm.getTime()));
  const vendas = aceitos.filter((i) => i.resultadoVenda === 'vendeu').length;
  const responderam = d.vendedores.filter((v) => v.disposicaoPagar);
  const pagariam = responderam.filter((v) => v.disposicaoPagar === 'sim').length;

  const metricas: MetricaDto[] = [
    { chave: 'presentes', titulo: 'Compradores por pregão', valor: mediaPresentes === null ? '—' : int.format(mediaPresentes), meta: 'Meta: 20 ou mais', situacao: situacaoMeta(mediaPresentes, 20) },
    { chave: 'retorno', titulo: 'Retorno de compradores', valor: formatarPct(retorno), meta: 'Meta: 40% ou mais (2+ pregões na semana)', situacao: situacaoMeta(retorno, 0.4) },
    { chave: 'lotes_interesse', titulo: 'Lotes com interesse', valor: formatarPct(lotesComInteresse), meta: 'Meta: 30% ou mais', situacao: situacaoMeta(lotesComInteresse, 0.3) },
    { chave: 'interesses_lote', titulo: 'Interesses por lote', valor: interessesPorLote === null ? '—' : int.format(interessesPorLote), meta: 'Meta: 2 ou mais', situacao: situacaoMeta(interessesPorLote, 2) },
    { chave: 'repescagem', titulo: 'Recuperação na repescagem', valor: formatarPct(recuperacao), meta: 'Meta: 10% ou mais', situacao: situacaoMeta(recuperacao, 0.1) },
    { chave: 'aceite', titulo: 'Taxa de aceite', valor: formatarPct(taxaAceite), meta: 'Meta: 70% ou mais', situacao: situacaoMeta(taxaAceite, 0.7) },
    { chave: 'tempo_aceite', titulo: 'Tempo até o aceite', valor: formatarDuracao(tempoAceite), meta: 'Meta: menos de 4h (mediana)', situacao: situacaoMeta(tempoAceite, 4 * 3600_000, false) },
    { chave: 'vendas', titulo: 'Leads que viraram venda', valor: aceitos.length ? `${vendas} de ${aceitos.length}` : '—', meta: 'Meta: 1 em 10', situacao: situacaoMeta(razao(vendas, aceitos.length), 0.1) },
    { chave: 'pagariam', titulo: 'Pagariam pelo lead', valor: responderam.length ? `${pagariam} de ${responderam.length}` : '—', meta: 'Meta: 60% ou mais', situacao: situacaoMeta(razao(pagariam, responderam.length), 0.6) },
    { chave: 'compradores', titulo: 'Compradores aprovados', valor: String(d.compradores.aprovados), meta: `${d.compradores.pendentes} aguardando aprovação`, situacao: 'info' },
    { chave: 'vendedores', titulo: 'Vendedores ativos na semana', valor: String(d.vendedoresAtivosSemana), meta: 'Meta: 10 ou mais', situacao: situacaoMeta(d.vendedoresAtivosSemana, 10) },
  ];

  const pregoes: PregaoMetricaDto[] = encerrados
    .slice()
    .sort((a, b) => b.inicio.getTime() - a.inicio.getTime())
    .slice(0, 10)
    .map((p) => {
      const pr = p.slots.filter((s) => s.fase === 'principal');
      return {
        id: p.id,
        inicio: p.inicio.toISOString(),
        categoria: p.categoria,
        compradores: p.presentes.length,
        lotes: pr.length,
        comInteresse: p.slots.filter((s) => s.interesses > 0).length,
        interesses: p.slots.reduce((s, x) => s + x.interesses, 0),
        aceitos: p.slots.reduce((s, x) => s + x.aceitos, 0),
      };
    });

  return { metricas, pregoes };
}

export interface CompradorOrigem {
  origem: string | null;
  status: string;
  presencas: number;
  interesses: number;
}

/**
 * Funil por origem do cadastro: cadastros → aprovados → foram a algum pregão → demonstraram interesse.
 * Convites viram uma linha só ("convite"); sem origem é "direto".
 */
export function calcularOrigens(compradores: CompradorOrigem[]): OrigemMetricaDto[] {
  const linhas = new Map<string, OrigemMetricaDto>();
  for (const c of compradores) {
    const origem = !c.origem ? 'direto' : c.origem.startsWith('convite-') ? 'convite' : c.origem;
    const l = linhas.get(origem) ?? { origem, cadastros: 0, aprovados: 0, presentes: 0, interesses: 0 };
    l.cadastros++;
    if (c.status === 'aprovada') l.aprovados++;
    if (c.presencas > 0) l.presentes++;
    if (c.interesses > 0) l.interesses++;
    linhas.set(origem, l);
  }
  return [...linhas.values()].sort((a, b) => b.cadastros - a.cadastros || a.origem.localeCompare(b.origem));
}
