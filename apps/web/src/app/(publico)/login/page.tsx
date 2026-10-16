import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CabecalhoAuth } from '@/components/CabecalhoAuth';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Entrar · Mascate B2B' };

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <CabecalhoAuth pergunta="Ainda não tem cadastro?" link="/cadastro" rotulo="Cadastrar empresa" />
      <main className="flex flex-1 items-start justify-center px-4 py-10 md:py-16">
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
