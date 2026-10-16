'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PORTES, type CategoriaDto, type CnpjConsultaDto } from '@mascate/shared';
import { AvisoErro, Campo, Check } from '@/components/Campo';
import { ErroApi, chamarApi, mascaraCnpj, mascaraTelefone, soDigitos } from '@/lib/cliente';

type Erros = Record<string, string | undefined>;

const botaoPrimario =
  'flex h-14 w-full items-center justify-center rounded-xl bg-preto text-[17px] font-extrabold text-amarelo disabled:cursor-not-allowed disabled:opacity-40';

function Progresso({ passo }: { passo: 1 | 2 }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[13px] font-extrabold">PASSO {passo} DE 2</span>
      <div className="h-1 flex-1 rounded-sm bg-preto" aria-hidden="true">
        <div className="h-1 rounded-sm bg-laranja" style={{ width: passo === 1 ? '50%' : '100%' }} />
      </div>
    </div>
  );
}

export function CadastroForm() {
  const router = useRouter();
  const [passo, setPasso] = useState<1 | 2>(1);

  // Passo 1
  const [cnpj, setCnpj] = useState('');
  const [empresa, setEmpresa] = useState<CnpjConsultaDto | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [porte, setPorte] = useState<string>(PORTES[1]);

  // Passo 2
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [categorias, setCategorias] = useState<CategoriaDto[]>([]);
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<CategoriaDto[]>('/categorias').then(setCategorias).catch(() => setCategorias([]));
  }, []);

  async function consultar(valor: string) {
    const digitos = soDigitos(valor);
    setEmpresa(null);
    setErroGeral(null);
    if (digitos.length !== 14) return;
    setConsultando(true);
    try {
      setEmpresa(await chamarApi<CnpjConsultaDto>(`/empresas/cnpj/${digitos}`));
      setErros({});
    } catch (e) {
      setErros({ cnpj: e instanceof ErroApi ? e.message : 'Não foi possível consultar o CNPJ.' });
    } finally {
      setConsultando(false);
    }
  }

  function alternar(id: string) {
    setEscolhidas((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    const novos: Erros = {};
    if (nome.trim().length < 2) novos.nome = 'Informe seu nome';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) novos.email = 'E-mail inválido';
    if (soDigitos(whatsapp).length < 10) novos.whatsapp = 'WhatsApp inválido';
    if (!escolhidas.length) novos.categoriaIds = 'Escolha ao menos uma categoria';
    if (!aceite) novos.aceiteTermos = 'É preciso aceitar os termos';
    setErros(novos);
    if (Object.keys(novos).length) return;

    setEnviando(true);
    setErroGeral(null);
    try {
      const r = await chamarApi<{ email: string }>('/empresas/cadastro', {
        body: { cnpj, porte, nome, email, whatsapp, categoriaIds: escolhidas, aceiteTermos: true },
      });
      router.push(`/login?email=${encodeURIComponent(r.email)}&novo=1`);
    } catch (e) {
      if (e instanceof ErroApi) {
        const campos = Object.fromEntries(
          Object.entries(e.dados.campos ?? {}).map(([k, v]) => [k, v[0]]),
        );
        setErros(campos);
        setErroGeral(e.message);
      } else {
        setErroGeral('Não foi possível enviar o cadastro.');
      }
      setEnviando(false);
    }
  }

  const cardForm =
    'flex w-full min-w-0 max-w-[560px] flex-col gap-5 rounded-[20px] border border-preto bg-white p-6 md:p-9';

  if (passo === 1) {
    const podeContinuar = !!empresa && empresa.ativa && !empresa.jaCadastrado;
    return (
      <form
        className={cardForm}
        onSubmit={(ev) => {
          ev.preventDefault();
          if (podeContinuar) setPasso(2);
        }}
      >
        <div className="flex flex-col gap-2.5">
          <Progresso passo={1} />
          <h1 className="text-[28px] md:text-[32px]">Cadastre sua empresa</h1>
          <p className="text-grafite">Comece pelo CNPJ. Os dados vêm direto da Receita.</p>
        </div>

        <Campo
          id="cnpj"
          rotulo="CNPJ"
          destaque
          inputMode="numeric"
          autoComplete="off"
          placeholder="00.000.000/0000-00"
          value={cnpj}
          erro={erros.cnpj}
          onChange={(e) => {
            const v = mascaraCnpj(e.target.value);
            setCnpj(v);
            if (soDigitos(v).length === 14) void consultar(v);
            else setEmpresa(null);
          }}
        />

        {consultando && <p className="text-sm font-semibold text-cinza">Consultando a Receita…</p>}

        {empresa && (
          <div className="grid grid-cols-2 gap-3.5 rounded-[14px] border border-preto p-[18px]">
            <div className="col-span-2 flex items-center gap-2">
              {empresa.ativa ? <Check /> : null}
              <span className="text-sm font-extrabold">
                {empresa.ativa ? 'CNPJ ativo' : `CNPJ com situação ${empresa.situacao.toLowerCase()}`}
              </span>
            </div>
            <div className="col-span-2">
              <div className="text-xs font-bold text-cinza">Razão social</div>
              <div className="font-bold">{empresa.razaoSocial}</div>
            </div>
            <div>
              <div className="text-xs font-bold text-cinza">Atividade principal</div>
              <div className="text-sm font-semibold">{empresa.atividadePrincipal ?? '—'}</div>
            </div>
            <div>
              <div className="text-xs font-bold text-cinza">Cidade</div>
              <div className="text-sm font-semibold">
                {empresa.cidade}/{empresa.uf}
              </div>
            </div>
          </div>
        )}

        {empresa && !empresa.ativa && (
          <AvisoErro>Só aceitamos CNPJ com situação ativa na Receita.</AvisoErro>
        )}
        {empresa?.jaCadastrado && (
          <AvisoErro>
            Este CNPJ já tem cadastro.{' '}
            <Link href="/login" className="underline">
              Entre com o e-mail cadastrado
            </Link>
            .
          </AvisoErro>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="porte" className="text-sm font-bold">
            Porte da empresa
          </label>
          <select
            id="porte"
            value={porte}
            onChange={(e) => setPorte(e.target.value)}
            className="h-[52px] rounded-xl border border-preto bg-white px-3 text-base"
          >
            {PORTES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={!podeContinuar} className={botaoPrimario}>
          Continuar
        </button>
        <p className="text-[13px] leading-relaxed text-cinza">
          O vendedor só vê os dados da sua empresa quando aceitar o seu interesse.
        </p>
      </form>
    );
  }

  return (
    <form className={`${cardForm} max-w-[720px]`} onSubmit={enviar} noValidate>
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setPasso(1)} className="text-sm font-bold underline">
            ← Voltar
          </button>
          <span className="text-[13px] font-extrabold">PASSO 2 DE 2</span>
          <div className="h-1 flex-1 rounded-sm bg-laranja" aria-hidden="true" />
        </div>
        <h1 className="text-[28px] md:text-[32px]">Quem vai participar dos pregões?</h1>
        <p className="text-sm text-cinza">{empresa?.razaoSocial}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Campo id="nome" rotulo="Seu nome" placeholder="Nome e sobrenome" autoComplete="name" value={nome} erro={erros.nome} onChange={(e) => setNome(e.target.value)} />
        <Campo id="email" rotulo="E-mail" type="email" placeholder="voce@empresa.com.br" autoComplete="email" value={email} erro={erros.email} onChange={(e) => setEmail(e.target.value)} />
        <Campo id="whatsapp" rotulo="WhatsApp" type="tel" placeholder="(11) 90000-0000" autoComplete="tel" value={whatsapp} erro={erros.whatsapp} onChange={(e) => setWhatsapp(mascaraTelefone(e.target.value))} />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-bold">
          O que você compra? Escolha quantas quiser. Itens dessas categorias aparecem em destaque.
        </legend>
        <div className="flex flex-wrap gap-2.5">
          {categorias.map((c) => {
            const marcada = escolhidas.includes(c.id);
            return (
              <label
                key={c.id}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-preto px-4 text-[15px] font-bold ${
                  marcada ? 'bg-amarelo' : 'bg-white'
                }`}
              >
                <input type="checkbox" checked={marcada} onChange={() => alternar(c.id)} className="h-4 w-4 accent-preto" />
                {c.nome}
              </label>
            );
          })}
        </div>
        {erros.categoriaIds && <span className="text-sm font-semibold text-laranja-escuro">{erros.categoriaIds}</span>}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-preto" />
          <span>
            Li e aceito os{' '}
            <Link href="/termos" className="font-bold underline">
              termos de uso
            </Link>{' '}
            e a{' '}
            <Link href="/privacidade" className="font-bold underline">
              política de privacidade
            </Link>
            .
          </span>
        </label>
        {erros.aceiteTermos && <span className="text-sm font-semibold text-laranja-escuro">{erros.aceiteTermos}</span>}
      </div>

      {erroGeral && <AvisoErro>{erroGeral}</AvisoErro>}

      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <p className="max-w-md text-sm leading-relaxed text-cinza">
          A gente confere e avisa pelo WhatsApp quando seu acesso estiver liberado. Enquanto isso, você já pode assistir
          aos pregões.
        </p>
        <button type="submit" disabled={enviando} className={`${botaoPrimario} md:w-56`}>
          {enviando ? 'Enviando…' : 'Enviar cadastro'}
        </button>
      </div>
    </form>
  );
}
