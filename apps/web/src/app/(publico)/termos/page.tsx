import { CONTATO_EMAIL, PaginaLegal, RESPONSAVEL } from '@/components/PaginaLegal';

export const metadata = { title: 'Termos de uso · Mascate B2B' };

// Versão do período de validação. Revisar com advogado antes do lançamento comercial.
export default function Page() {
  return (
    <PaginaLegal titulo="Termos de uso" atualizado="17/10/2026">
      <p>
        O Mascate B2B é uma plataforma que apresenta lotes de estoque de empresas vendedoras em pregões ao vivo, com hora
        marcada, para empresas compradoras. Nesta fase de validação, a plataforma é operada por {RESPONSAVEL}.
      </p>
      <h2>Quem pode usar</h2>
      <ul>
        <li>Somente empresas com CNPJ ativo na Receita Federal, representadas por uma pessoa com poderes para isso.</li>
        <li>O cadastro passa por aprovação manual. Podemos recusar ou suspender cadastros com dados falsos ou uso indevido.</li>
      </ul>
      <h2>Como funciona</h2>
      <ul>
        <li>Cada lote fica alguns minutos na sala do pregão, com preço, quantidade e condições informados pelo vendedor.</li>
        <li>Ao clicar em &quot;Tenho interesse&quot;, você autoriza que o vendedor daquele lote receba os dados de contato da sua empresa, caso ele aceite o interesse.</li>
        <li>A negociação, o pagamento, a nota fiscal e a entrega acontecem diretamente entre comprador e vendedor, fora da plataforma.</li>
        <li>Não é um leilão: não há lances e o preço não muda durante o pregão.</li>
      </ul>
      <h2>Responsabilidades</h2>
      <ul>
        <li>As informações de cada lote são de responsabilidade do vendedor. Conferimos o anúncio, mas não garantimos estoque, qualidade, validade ou entrega.</li>
        <li>O Mascate não é parte da compra e venda e não intermedeia pagamentos.</li>
        <li>É proibido usar a plataforma para obter contatos sem intenção real de compra, copiar o conteúdo dos pregões ou tentar identificar vendedores fora do fluxo de aceite.</li>
      </ul>
      <h2>Preço</h2>
      <p>Participar como comprador é gratuito. Durante a validação, os vendedores também não pagam pelos contatos recebidos.</p>
      <h2>Mudanças e contato</h2>
      <p>
        Podemos atualizar estes termos; a data no topo mostra a versão em vigor. Dúvidas: <strong>{CONTATO_EMAIL}</strong>.
      </p>
    </PaginaLegal>
  );
}
