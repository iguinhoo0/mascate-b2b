import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/servidor';
import { ProximosPregoes } from './ProximosPregoes';

export const metadata = { title: 'Próximos pregões · Mascate B2B' };

export default async function Page() {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  return <ProximosPregoes usuario={usuario} />;
}
