import { Inter, Instrument_Serif } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['italic', 'normal'],
  variable: '--font-serif',
  display: 'swap',
})

export default function LookbookLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${inter.variable} ${serif.variable}`}>{children}</div>
}
