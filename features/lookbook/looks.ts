import type { GarmentKind } from '../../types'

export type Variant = { id: number; title: string; available: boolean }
export type Piece = {
  handle: string
  title: string
  kind: GarmentKind
  price: number
  compareAt?: number
  image: string
  detail?: string
  material?: string
  fit?: string
  spot: [number, number]
  variants: Variant[]
}
export type Look = {
  name: string
  line: string
  tone: string
  model: string
  alt: string
  pieces: Piece[]
}

let id = 4000
const sizes = (list: string[], out: string[] = []): Variant[] =>
  list.map((title) => ({ id: ++id, title, available: !out.includes(title) }))
const CLOTHES = ['XS', 'S', 'M', 'L']
const SHOES = ['37', '38', '39', '40', '41']
const ONE = ['One size']

export const COLLECTION = { season: 'Resort 2027', title: 'Soft tailoring\nfor long days.' }

export const LOOKS: Look[] = [
  {
    name: 'Sand',
    line: 'A loose linen suit worn with nothing underneath but a tank and the sun.',
    tone: '#161412',
    model: 'https://studio.smartduke.com/demo/solene-runway/img/look1-model.webp',
    alt: 'Model in a sand linen blazer and wide trousers',
    pieces: [
      {
        handle: 'linen-blazer',
        title: 'Oversized linen blazer',
        kind: 'jacket',
        price: 28000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look1-a.webp',
        spot: [22, 30],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'linen-trousers',
        title: 'Wide linen trousers',
        kind: 'pants',
        price: 19000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look1-b.webp',
        spot: [62, 70],
        variants: sizes(CLOTHES, ['L']),
      },
      {
        handle: 'leather-sandals',
        title: 'Tan leather sandals',
        kind: 'sandal',
        price: 16000,
        compareAt: 21000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look1-c.webp',
        spot: [66, 97],
        variants: sizes(SHOES),
      },
    ],
  },
  {
    name: 'Terracotta',
    line: 'One knitted dress in the colour of roof tiles, and a bag big enough for the market.',
    tone: '#1c1213',
    model: 'https://studio.smartduke.com/demo/solene-runway/img/look2-model.webp',
    alt: 'Model in a terracotta knit dress with a raffia tote',
    pieces: [
      {
        handle: 'knit-dress',
        title: 'Ribbed knit midi dress',
        kind: 'shirt',
        price: 24000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look2-a.webp',
        spot: [54, 38],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'raffia-tote',
        title: 'Woven raffia tote',
        kind: 'bag',
        price: 14500,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look2-b.webp',
        spot: [24, 70],
        variants: sizes(ONE),
      },
      {
        handle: 'suede-mules',
        title: 'Flat suede mules',
        kind: 'shoe',
        price: 13500,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look2-c.webp',
        spot: [64, 97],
        variants: sizes(SHOES, ['37']),
      },
    ],
  },
  {
    name: 'Ink',
    line: 'Evening tailoring with the jacket left at home: a waistcoat, a long trouser, a flat shoe.',
    tone: '#0f1014',
    model: 'https://studio.smartduke.com/demo/solene-runway/img/look3-model.webp',
    alt: 'Model in a black waistcoat and wide trousers',
    pieces: [
      {
        handle: 'tailored-waistcoat',
        title: 'Tailored waistcoat',
        kind: 'jacket',
        price: 21000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look3-a.webp',
        spot: [36, 30],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'column-trousers',
        title: 'Column trousers',
        kind: 'pants',
        price: 23000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look3-b.webp',
        spot: [66, 68],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'leather-loafers',
        title: 'Soft leather loafers',
        kind: 'shoe',
        price: 26000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look3-c.webp',
        spot: [66, 96],
        variants: sizes(SHOES),
      },
    ],
  },
  {
    name: 'Sky',
    line: 'A shirt two sizes up, white denim and a small bag worn across the body.',
    tone: '#11161d',
    model: 'https://studio.smartduke.com/demo/solene-runway/img/look4-model.webp',
    alt: 'Model in a pale blue shirt and white jeans',
    pieces: [
      {
        handle: 'poplin-shirt',
        title: 'Oversized poplin shirt',
        kind: 'shirt',
        price: 15500,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look4-a.webp',
        spot: [72, 25],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'white-jeans',
        title: 'Wide white jeans',
        kind: 'jeans',
        price: 17500,
        compareAt: 22000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look4-b.webp',
        spot: [62, 70],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'belt-bag',
        title: 'Leather belt bag',
        kind: 'bag',
        price: 19500,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look4-c.webp',
        spot: [35, 36],
        variants: sizes(ONE),
      },
    ],
  },
  {
    name: 'Butter',
    line: 'A slip dress the colour of butter, with a soft cardigan thrown over it for the walk home.',
    tone: '#181610',
    model: 'https://studio.smartduke.com/demo/solene-runway/img/look5-model.webp',
    alt: 'Model in a butter slip dress with a cream cardigan',
    pieces: [
      {
        handle: 'slip-dress',
        title: 'Bias-cut slip dress',
        kind: 'shirt',
        price: 22000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look5-a.webp',
        spot: [50, 62],
        variants: sizes(CLOTHES, ['XS']),
      },
      {
        handle: 'cotton-cardigan',
        title: 'Fine cotton cardigan',
        kind: 'sweatshirt',
        price: 16500,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look5-b.webp',
        spot: [20, 36],
        variants: sizes(CLOTHES),
      },
      {
        handle: 'shoulder-bag',
        title: 'Small shoulder bag',
        kind: 'bag',
        price: 29000,
        image: 'https://studio.smartduke.com/demo/solene-runway/img/look5-c.webp',
        spot: [86, 37],
        variants: sizes(ONE),
      },
    ],
  },
]

export const money = (cents: number) =>
  '$' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0 })
