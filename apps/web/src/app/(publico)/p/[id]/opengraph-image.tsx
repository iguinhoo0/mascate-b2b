import { ImageResponse } from 'next/og';
import { buscarPregaoPublico } from '@/lib/api';
import { diaFixo as dia, hora } from '@/lib/tempo';

export const alt = 'Pregão B2B ao vivo no Mascate';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Prévia do link no WhatsApp e nas redes: categoria, data e número de lotes. */
export default async function Imagem({ params }: { params: Promise<{ id: string }> }) {
  const p = await buscarPregaoPublico((await params).id);
  const titulo = p ? `PREGÃO DE ${p.categoria.toUpperCase()}` : 'PREGÕES B2B AO VIVO';
  const quando = p ? `${dia(p.inicio)}, ${hora(p.inicio)}` : 'Lotes de estoque com hora marcada';
  const itens = p ? p.itens.slice(0, 3).map((i) => i.nome) : [];

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#FFD400', padding: 64, color: '#111111' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 36, fontWeight: 900 }}>MASCATE B2B</span>
          <span style={{ background: '#FF5A1F', padding: '10px 20px', borderRadius: 10, fontSize: 28, fontWeight: 800 }}>AO VIVO · SÓ CNPJ</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <span style={{ fontSize: 78, fontWeight: 900, lineHeight: 1 }}>{titulo}</span>
          <span style={{ fontSize: 40, fontWeight: 700 }}>{quando}</span>
        </div>
        <div style={{ display: 'flex', background: '#111111', color: '#FFFFFF', borderRadius: 18, padding: '22px 28px', fontSize: 30, fontWeight: 700, gap: 24 }}>
          <span style={{ color: '#FFD400' }}>{p ? `${p.itens.length} LOTES` : 'ESTOQUE'}</span>
          <span style={{ display: 'flex', overflow: 'hidden' }}>{itens.length ? itens.join(' · ') : 'Preço e condições ao vivo'}</span>
        </div>
      </div>
    ),
    size,
  );
}
