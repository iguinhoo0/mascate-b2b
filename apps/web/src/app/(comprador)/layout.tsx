import { redirect } from 'next/navigation';
import { CabecalhoComprador } from '@/components/comprador/CabecalhoComprador';
import { usuarioAtual } from '@/lib/servidor';

export default async function CompradorLayout({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  return (
    <div className="flex min-h-screen flex-col">
      <CabecalhoComprador usuario={usuario} />
      {children}
    </div>
  );
}
