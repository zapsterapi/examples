import { LOGO_VIEWBOX, SYMBOL_PATHS, SYMBOL_VIEWBOX, WORDMARK_PATH } from './logo-paths'

const GREEN = '#14DD95'
const WORDMARK_ON_DARK = '#FFFFFF'

interface LogoProps {
  height?: number
}

/** Official horizontal logo for dark backgrounds, as inline SVG. */
export function Logo({ height = 28 }: LogoProps) {
  return (
    <svg
      aria-label="Zapster API"
      fill="none"
      height={height}
      role="img"
      viewBox={`0 0 ${LOGO_VIEWBOX.width} ${LOGO_VIEWBOX.height}`}
      width={(height * LOGO_VIEWBOX.width) / LOGO_VIEWBOX.height}
      xmlns="http://www.w3.org/2000/svg"
    >
      {SYMBOL_PATHS.map((d) => (
        <path d={d} fill={GREEN} key={d.slice(0, 12)} />
      ))}
      <path d={WORDMARK_PATH} fill={WORDMARK_ON_DARK} />
    </svg>
  )
}

interface LogoSymbolProps {
  size?: number
}

/** The logo symbol alone, for small or square slots. */
export function LogoSymbol({ size = 24 }: LogoSymbolProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox={`0 0 ${SYMBOL_VIEWBOX.width} ${SYMBOL_VIEWBOX.height}`}
      width={(size * SYMBOL_VIEWBOX.width) / SYMBOL_VIEWBOX.height}
      xmlns="http://www.w3.org/2000/svg"
    >
      {SYMBOL_PATHS.map((d) => (
        <path d={d} fill={GREEN} key={d.slice(0, 12)} />
      ))}
    </svg>
  )
}
