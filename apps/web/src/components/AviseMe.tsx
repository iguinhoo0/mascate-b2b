'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { CategoriaDto } from '@mascate/shared';
import { AvisoErro, Campo } from '@/components/Campo';
import { ErroApi, chamarApi, mascaraCnpj, mascaraTelefone } from '@/lib/cliente';
import { lerOrigem } from '@/lib/origem';

type Props = {
  /** Com uma categoria só, o seletor some (página do pregão). */
  categorias: Pick<CategoriaDto, 'id' | 'nome'>[];
  escuro?: boolean;
};

/** "Avise-me desta categoria": quem ainda não quer se cadastrar deixa o WhatsApp. */
export function AviseMe({ categorias, escuro }: Props) {
  const [categoriaId, setCategoriaId] = useState(categorias.length === 1 ? categorias[0]!.id : '');
  const [cnpj, setCnpj] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [nome, setNome] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);

  const categoria = categorias.find((c) => c.id === categoriaId);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!categoriaId) {
      setErros({ categoriaId: 'Escolha a categoria' });
      return;
    }
    setEnviando(true);
    setErro(null);
    setErros({});
    try {
      await chamarApi('/avisos', { body: { categoriaId, cnpj, whatsapp, nome: nome || undefined, origem: lerOrigem().origem } });
      setPronto(true);
    } catch (e) {
      if (e instanceof ErroApi) {
        setErros(Object.fromEntries(Object.entries(e.dados.campos ?? {}).map(([k, v]) => [k, v[0] ?? ''])));
        setErro(e.message);
      } else setErro('Não foi possível enviar. Tente de novo.');
    } finally {
      setEnviando(false);
    }
  }

  const caixa = escuro ? 'bg-preto text-white' : 'border-[3px] border-preto bg-white shadow-[6px_6px_0_#FFD400]';

  if (pronto) {
    return (
      <div className={`flex flex-col gap-2 rounded-[18px] p-6 ${caixa}`} role="status">
        <span className={`font-display text-2xl ${escuro ? 'text-amarelo' : ''}`}>PRONTO!</span>
        <p>Vamos te chamar no WhatsApp quando o próximo pregão de {categoria?.nome ?? 'sua categoria'} for marcado.</p>
        <Link href="/cadastro" className={`self-start font-bold ${escuro ? 'text-amarelo' : ''}`}>Quer garantir acesso já? Cadastre a empresa →</Link>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className={`flex flex-col gap-4 rounded-[18px] p-6 ${caixa}`}>
      <div className="flex flex-col gap-1">
        <span className={`text-sm font-extrabold ${escuro ? 'text-amarelo' : 'text-laranja-escuro'}`}>AVISE-ME</span>
        <h3 className="text-2xl leading-tight">
          {categorias.length === 1 ? `Me avise do próximo pregão de ${categorias[0]!.nome}` : 'Me avise quando tiver pregão da minha categoria'}
        </h3>
        <p className={escuro ? 'text-[#CCC]' : 'text-grafite'}>Sem cadastro agora. Você recebe só o aviso no WhatsApp.</p>
      </div>
      {categorias.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="aviso-categoria" className="text-sm font-bold">Categoria</label>
          <select
            id="aviso-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            className="h-[52px] rounded-xl border border-preto bg-white px-3 text-base text-preto"
          >
            <option value="">Escolha…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
          {erros.categoriaId && <span className="text-sm font-semibold text-laranja-escuro">{erros.categoriaId}</span>}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="aviso-cnpj" rotulo="CNPJ" autoCapitalize="characters" autoComplete="off" placeholder="00.000.000/0000-00" value={cnpj} erro={erros.cnpj} onChange={(e) => setCnpj(mascaraCnpj(e.target.value))} />
        <Campo id="aviso-whatsapp" rotulo="WhatsApp" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" value={whatsapp} erro={erros.whatsapp} onChange={(e) => setWhatsapp(mascaraTelefone(e.target.value))} />
      </div>
      <Campo id="aviso-nome" rotulo="Seu nome (opcional)" autoComplete="name" maxLength={120} value={nome} erro={erros.nome} onChange={(e) => setNome(e.target.value)} />
      {erro && <AvisoErro>{erro}</AvisoErro>}
      <button type="submit" disabled={enviando} className="h-14 rounded-xl bg-laranja font-display text-preto disabled:opacity-50">
        {enviando ? 'ENVIANDO…' : 'ME AVISE'}
      </button>
      <p className={`text-xs ${escuro ? 'text-[#CCC]' : 'text-cinza'}`}>
        Usamos esses dados só para esse aviso. Veja a <Link href="/privacidade" className={escuro ? 'text-white' : ''}>Política de Privacidade</Link>.
      </p>
    </form>
  );
}
