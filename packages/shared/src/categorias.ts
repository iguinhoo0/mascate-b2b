/**
 * Catálogo inicial de categorias e subcategorias.
 * Cada pregão pertence a UMA categoria (nunca mistura categorias).
 * As subcategorias etiquetam o lote e servem de filtro de interesse do comprador.
 * O seed do banco usa esta lista, na ordem em que aparece (campo `ordem`).
 * Só categorias ativas recebem lotes e pregões; as inativas aparecem no cadastro
 * do comprador para medir demanda. Subcategorias são criadas quando a categoria abrir.
 */
export interface CategoriaSeed {
  slug: string;
  nome: string;
  ativa: boolean;
  subcategorias: { slug: string; nome: string }[];
}

export const CATEGORIAS: CategoriaSeed[] = [
  {
    slug: 'alimentos-e-bebidas',
    nome: 'Alimentos e Bebidas',
    ativa: true,
    subcategorias: [
      { slug: 'bomboniere-e-doces', nome: 'Bomboniere e Doces' },
      { slug: 'biscoitos-e-snacks', nome: 'Biscoitos e Snacks' },
      { slug: 'laticinios-e-queijos', nome: 'Laticínios e Queijos' },
      { slug: 'carnes-aves-e-embutidos', nome: 'Carnes, Aves e Embutidos' },
      { slug: 'congelados', nome: 'Congelados' },
      { slug: 'mercearia-seca', nome: 'Mercearia Seca' },
      { slug: 'conservas-molhos-e-condimentos', nome: 'Conservas, Molhos e Condimentos' },
      { slug: 'bebidas-nao-alcoolicas', nome: 'Bebidas Não Alcoólicas' },
      { slug: 'bebidas-alcoolicas', nome: 'Bebidas Alcoólicas' },
      { slug: 'padaria-e-panificacao', nome: 'Padaria e Panificação' },
      { slug: 'hortifruti', nome: 'Hortifrúti' },
      { slug: 'insumos-e-food-service', nome: 'Insumos e Food Service' },
    ],
  },
  {
    slug: 'embalagens',
    nome: 'Embalagens',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'higiene-e-limpeza',
    nome: 'Higiene e Limpeza',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'materia-prima-e-quimica',
    nome: 'Matéria-prima e Química',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'textil-e-vestuario',
    nome: 'Têxtil e Vestuário',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'industrial-e-manutencao',
    nome: 'Industrial e Manutenção',
    ativa: false,
    subcategorias: [
      { slug: 'rolamentos-e-transmissao', nome: 'Rolamentos e Transmissão' },
      { slug: 'epi', nome: 'EPI' },
      { slug: 'ferramentas', nome: 'Ferramentas' },
    ],
  },
  {
    slug: 'construcao',
    nome: 'Construção',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'eletroeletronicos',
    nome: 'Eletroeletrônicos',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'autopecas',
    nome: 'Autopeças',
    ativa: false,
    subcategorias: [],
  },
  {
    slug: 'utilidades-domesticas',
    nome: 'Utilidades Domésticas',
    ativa: false,
    subcategorias: [],
  },
];
