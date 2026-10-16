# apps/web (Next.js)

- App Router em `src/app`: `(publico)` (início, cadastro, login), `(comprador)` (pregões,
  sala, meus interesses) e `admin/`.
- Cada tela tem o mockup correspondente em `docs/mockups/`; siga o layout e os textos de lá.
- Chamadas à API em `src/lib/api.ts` (`NEXT_PUBLIC_API_URL`), com cookie de sessão (`credentials: 'include'`).
- Cores e fontes vêm do `@theme` em `src/app/globals.css` (`bg-amarelo`, `text-laranja`, `font-display`...).
- Mobile first: as telas de celular dos mockups têm 390px de largura.
