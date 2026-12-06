import { LogoSymbol } from './logo'

const ZAPSTER_URL =
  'https://zapsterapi.com/?utm_source=crm-whatsapp&utm_medium=example&utm_campaign=examples'

export function PoweredBy() {
  return (
    <a
      className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
      href={ZAPSTER_URL}
      rel="noopener"
      target="_blank"
    >
      <LogoSymbol size={16} />
      <span>
        Powered by <span className="font-medium text-foreground-muted">Zapster</span>
      </span>
    </a>
  )
}
