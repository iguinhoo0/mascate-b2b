import { CONTATO_EMAIL, PaginaLegal, RESPONSAVEL } from '@/components/PaginaLegal';

export const metadata = { title: 'Política de privacidade · Mascate B2B' };

// Versão do período de validação. Revisar com advogado antes do lançamento comercial.
export default function Page() {
  return (
    <PaginaLegal titulo="Política de privacidade" atualizado="17/10/2026">
      <p>
        Esta política explica quais dados pessoais o Mascate B2B trata, para quê e como você exerce seus direitos pela Lei
        Geral de Proteção de Dados (Lei 13.709/2018). O controlador dos dados nesta fase é {RESPONSAVEL}, contato{' '}
        <strong>{CONTATO_EMAIL}</strong>.
      </p>
      <h2>Dados que coletamos</h2>
      <ul>
        <li>Da empresa: CNPJ e dados públicos da Receita (razão social, atividade, cidade), porte e categorias de interesse.</li>
        <li>Da pessoa responsável: nome, e-mail e WhatsApp.</li>
        <li>De uso: entradas na sala do pregão, interesses demonstrados, quantidade e observação que você escrever, e o link pelo qual você chegou ao cadastro (por exemplo, um convite).</li>
        <li>No &quot;Avise-me&quot;: CNPJ, WhatsApp, nome (se informado) e a categoria escolhida.</li>
      </ul>
      <h2>Para que usamos</h2>
      <ul>
        <li>Validar que a empresa existe e está ativa (consulta pública de CNPJ).</li>
        <li>Enviar o código de acesso por e-mail e avisar sobre seu cadastro pelo WhatsApp.</li>
        <li>Quem pediu &quot;Avise-me&quot;: chamar pelo WhatsApp quando houver pregão da categoria escolhida.</li>
        <li>Repassar ao vendedor de um lote os seus dados de contato quando você demonstra interesse e ele aceita. Antes do aceite, o vendedor vê só um perfil sem identificação (segmento, porte e cidade).</li>
        <li>Medir o funcionamento da plataforma (presença nos pregões, interesses, aceites).</li>
      </ul>
      <p>A base legal é a execução do serviço que você solicitou e o seu consentimento ao demonstrar interesse em um lote.</p>
      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Com o vendedor do lote, só depois do seu interesse e do aceite dele.</li>
        <li>Com fornecedores que fazem a plataforma funcionar: hospedagem (Railway), banco de dados (Neon), envio de e-mail (Resend) e armazenamento de fotos (Cloudflare).</li>
        <li>Não vendemos dados pessoais.</li>
      </ul>
      <h2>Por quanto tempo</h2>
      <ul>
        <li>Enquanto sua conta existir. Registros de entrada na sala são apagados depois de cerca de um ano; códigos de acesso, em até dois dias. Pedidos de &quot;Avise-me&quot; são apagados depois de um ano, ou antes, se você pedir.</li>
      </ul>
      <h2>Seus direitos</h2>
      <ul>
        <li>Acessar, corrigir ou pedir a exclusão dos seus dados, e revogar o consentimento.</li>
        <li>Você pode excluir sua conta a qualquer momento em <strong>Meus interesses → Excluir minha conta</strong>, ou pedindo por {CONTATO_EMAIL}.</li>
        <li>Contatos já repassados a vendedores antes da exclusão ficam com eles; peça diretamente ao vendedor se quiser que apague.</li>
      </ul>
      <h2>Segurança</h2>
      <p>
        O acesso é feito por código de uso único enviado por e-mail, guardado de forma cifrada. A conexão é protegida por
        HTTPS e o acesso aos dados é restrito à administração da plataforma.
      </p>
    </PaginaLegal>
  );
}
