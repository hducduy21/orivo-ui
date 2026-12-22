import { Link } from 'react-router-dom'
import type { TFn } from '../../../data/i18n'
import { useProgressCrs } from './crContext'

interface Props {
  code: string
  t: TFn
  /** The label sits in a dialog that must close when it leads away. */
  onNavigate?: () => void
}

/** `CR-01 · Completed`, a link that opens the CR in the CR tab (US-66). */
export function CrLabel({ code, t, onNavigate }: Props) {
  const { refs, base } = useProgressCrs()
  const ref = refs.find((r) => r.code === code)
  if (!ref || !base) return <span className="text-[12px] text-(--app-ink2)">{code}</span>
  const status = t(`cr.status.${ref.status}`)
  return (
    <Link
      to={`${base}/change-requests/${ref.id}`}
      onClick={onNavigate}
      aria-label={t('progressView.openCr', { code })}
      className="text-[12px] font-semibold text-(--blue-600) compact:inline-flex compact:min-h-11 compact:items-center"
    >
      {code}
      {status !== `cr.status.${ref.status}` ? ` · ${status}` : ''}
    </Link>
  )
}
