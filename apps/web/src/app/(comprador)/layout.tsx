import { redirect } from 'next/navigation';
import { CabecalhoComprador } from '@/components/comprador/CabecalhoComprador';
import { VigiaSessao } from '@/components/VigiaSessao';
import { rotaDeLogin, usuarioAtual } from '@/lib/servidor';

export default async function CompradorLayout({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect(await rotaDeLogin('/pregoes'));
  return (
    <div className="flex min-h-screen flex-col">
      <VigiaSessao />
      <CabecalhoComprador usuario={usuario} />
      {children}
    </div>
  );
}
