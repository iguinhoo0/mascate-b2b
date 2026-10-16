import type { Metadata } from 'next';
import { CabecalhoAuth } from '@/components/CabecalhoAuth';
import { Check } from '@/components/Campo';
import { ProximoPregaoCard } from '@/components/ProximoPregaoCard';
import { CadastroForm } from './CadastroForm';

export const metadata: Metadata = { title: 'Cadastre sua empresa · Mascate B2B' };

export default function CadastroPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <CabecalhoAuth pergunta="Já tem cadastro?" link="/login" rotulo="Entrar" />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col-reverse items-start gap-8 px-4 py-8 md:flex-row md:gap-12 md:px-8 md:py-12">
        <section className="flex w-full min-w-0 flex-col gap-5 rounded-[20px] bg-amarelo p-6 md:flex-1 md:p-9">
          <h2 className="text-2xl leading-tight md:text-[32px]">Lotes de estoque ao vivo, para quem compra com CNPJ.</h2>
          <ul className="flex flex-col gap-3.5 text-base leading-normal text-[#333]">
            <li className="flex gap-3"><Check />Gratuito para compradores</li>
            <li className="flex gap-3"><Check />Preço, quantidade, condições e frete no mesmo card</li>
            <li className="flex gap-3"><Check />Você negocia direto com o vendedor</li>
          </ul>
          <ProximoPregaoCard />
        </section>
        <CadastroForm />
      </main>
    </div>
  );
}
