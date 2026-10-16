import { redirect } from 'next/navigation';
import { MenuAdmin } from '@/components/admin/MenuAdmin';
import { usuarioAtual } from '@/lib/servidor';

// A API também exige o papel admin em todas as rotas /admin; aqui é só para não mostrar a tela.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  if (usuario.papel !== 'admin') redirect('/pregoes');

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <MenuAdmin nome={usuario.nome} />
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
