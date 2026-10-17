'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { UsuarioSessaoDto } from '@mascate/shared';
import { AvisoErro, Campo } from '@/components/Campo';
import { ErroApi, chamarApi, soDigitos } from '@/lib/cliente';
import { Spinner } from '@/components/Carregando';

const ESPERA_REENVIO = 60;
const botaoPrimario =
  'flex h-14 w-full items-center justify-center rounded-xl bg-preto text-[17px] font-extrabold text-amarelo disabled:cursor-not-allowed disabled:opacity-40';

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const emailInicial = params.get('email') ?? '';
  const veioDoCadastro = params.get('novo') === '1';
  const expirou = params.get('expirou') === '1';
  // Volta para onde estava quando a sessão caiu (só caminhos internos).
  const volta = params.get('volta');
  const voltaSegura = volta && /^\/(?!\/)/.test(volta) ? volta : null;

  // Vindo do cadastro, o código já foi enviado: começa direto no passo do código.
  const [etapa, setEtapa] = useState<'email' | 'codigo'>(veioDoCadastro && emailInicial ? 'codigo' : 'email');
  const [email, setEmail] = useState(emailInicial);
  const [codigo, setCodigo] = useState('');
  const [espera, setEspera] = useState(veioDoCadastro ? ESPERA_REENVIO : 0);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const inputCodigo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  useEffect(() => {
    if (etapa === 'codigo') inputCodigo.current?.focus();
  }, [etapa]);

  async function pedirCodigo() {
    setCarregando(true);
    setErro(null);
    try {
      await chamarApi('/auth/codigo', { body: { email } });
      setEtapa('codigo');
      setCodigo('');
      setEspera(ESPERA_REENVIO);
    } catch (e) {
      if (e instanceof ErroApi && e.dados.aguardarSegundos) {
        setEtapa('codigo');
        setEspera(e.dados.aguardarSegundos);
      }
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível enviar o código.');
    } finally {
      setCarregando(false);
    }
  }

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault();
    if (codigo.length !== 6) {
      setErro('O código tem 6 dígitos.');
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      const usuario = await chamarApi<UsuarioSessaoDto>('/auth/entrar', { body: { email, codigo } });
      const ehAdmin = usuario.papel === 'admin';
      const destino = voltaSegura && voltaSegura.startsWith('/admin') === ehAdmin ? voltaSegura : ehAdmin ? '/admin' : '/pregoes';
      router.push(destino);
      router.refresh();
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : 'Não foi possível entrar.');
      setCarregando(false);
    }
  }

  const card = 'flex w-full max-w-[480px] flex-col gap-5 rounded-[20px] border border-preto bg-white p-6 md:p-9';

  if (etapa === 'email') {
    return (
      <form
        className={card}
        onSubmit={(ev) => {
          ev.preventDefault();
          void pedirCodigo();
        }}
      >
        <div className="flex flex-col gap-2">
          <h1 className="text-[28px] md:text-[32px]">Entrar</h1>
          <p className="text-grafite">Informe o e-mail do cadastro. Vamos mandar um código de 6 dígitos.</p>
        </div>
        {expirou && !erro && (
          <div role="status" className="rounded-xl border-2 border-preto bg-amarelo px-4 py-3 text-sm font-semibold">
            Sua sessão terminou. Entre de novo para continuar.
          </div>
        )}
        <Campo id="email" rotulo="E-mail" type="email" autoComplete="email" placeholder="voce@empresa.com.br" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {erro && <AvisoErro>{erro}</AvisoErro>}
        <button type="submit" disabled={carregando || !email} className={botaoPrimario}>
          {carregando ? <><Spinner className="mr-2" />Enviando</> : 'Receber código'}
        </button>
        <div className="rounded-xl bg-creme px-4 py-3 text-sm leading-relaxed">
          Sem senha para lembrar: o acesso é por um código enviado ao seu e-mail.
        </div>
      </form>
    );
  }

  const mm = Math.floor(espera / 60);
  const ss = String(espera % 60).padStart(2, '0');

  return (
    <form className={card} onSubmit={entrar}>
      <div className="flex flex-col gap-2">
        {veioDoCadastro && (
          <span className="self-start rounded-full bg-amarelo px-3 py-1 text-xs font-extrabold">CADASTRO ENVIADO</span>
        )}
        <h1 className="text-[28px] md:text-[32px]">Digite o código</h1>
        <p className="text-grafite">
          {veioDoCadastro ? 'Se o cadastro foi aceito, mandamos' : 'Se o e-mail estiver cadastrado, mandamos'} um código de 6 dígitos para{' '}
          <strong className="text-preto">{email}</strong>. Ele vale por 10 minutos.
        </p>
      </div>
      <Campo
        ref={inputCodigo}
        id="codigo"
        rotulo="Código"
        destaque
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        className="text-center text-2xl tracking-[0.4em]"
        value={codigo}
        onChange={(e) => setCodigo(soDigitos(e.target.value).slice(0, 6))}
      />
      {erro && <AvisoErro>{erro}</AvisoErro>}
      <button type="submit" disabled={carregando} className={botaoPrimario}>
        {carregando ? <><Spinner className="mr-2" />Entrando</> : 'Entrar'}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        {espera > 0 ? (
          <span className="text-cinza">
            Reenviar código em {mm}:{ss}
          </span>
        ) : (
          <button type="button" onClick={() => void pedirCodigo()} disabled={carregando} className="font-bold underline">
            Reenviar código
          </button>
        )}
        <button
          type="button"
          className="font-bold underline"
          onClick={() => {
            setEtapa('email');
            setErro(null);
          }}
        >
          Usar outro e-mail
        </button>
      </div>
      <div className="rounded-xl bg-creme px-4 py-3 text-sm leading-relaxed">
        Não chegou? Veja a caixa de spam e confira o e-mail. Se esse CNPJ ou e-mail já tinha cadastro, entre com o e-mail usado antes.
      </div>
    </form>
  );
}
