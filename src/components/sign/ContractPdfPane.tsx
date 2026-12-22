import type { TFn } from '../../data/i18n'
import { useIsCompact } from '../../hooks/useIsCompact'
import { Ico } from '../shared'
import type { PdfState } from '../../hooks/usePdfBlob'
import { LoadError } from '../LoadError'
import { linkButton } from './styles'

type Props = {
  pdf: PdfState
  onRetry: () => void
  t: TFn
  title: string
  notFound: string
  error: string
  fileName: string
  /** Contract number, shown on the phone document card. */
  number?: string | null
}

const ICON_LINK =
  'flex size-11 flex-none items-center justify-center rounded-v2-sm border border-v2-line bg-v2-surface text-[18px] text-v2-ink'

/** UI v2 PDF pane of the signing screen: "Download" and "Open in a new tab" above the frame. */
export function ContractPdfPane({ pdf, onRetry, t, title, notFound, error, fileName, number }: Props) {
  const compact = useIsCompact()
  if (pdf.status === 'loading')
    return (
      <div role="status" className="p-10 text-center text-v2-base text-v2-ink2">
        {t('common.loading')}
      </div>
    )
  if (pdf.status === 'notFound')
    return (
      <div role="status" className="p-10 text-center text-v2-base text-v2-ink2">
        {notFound}
      </div>
    )
  if (pdf.status === 'error') return <LoadError t={t} message={error} onRetry={onRetry} />
  // Phones: a compact document card; the PDF opens in the browser's own viewer (BUG-031).
  if (compact)
    return (
      <div className="v2-card flex items-center gap-2 p-4">
        <span aria-hidden="true" className="flex h-[60px] w-12 flex-none max-[360px]:hidden items-center justify-center rounded-md border border-v2-line bg-white text-[22px] text-[#5f6673]">
          <Ico.doc />
        </span>
        <div className="min-w-0 flex-1">
          <div className="leading-snug font-semibold">{title}</div>
          {number && <div className="v2-mono mt-0.5 text-v2-xs wrap-anywhere text-v2-ink3">{number}</div>}
        </div>
        <a href={pdf.url} download={fileName} aria-label={t('sign.download')} className={ICON_LINK}>
          <Ico.download />
        </a>
        <a href={pdf.url} target="_blank" rel="noreferrer" aria-label={t('sign.openTab')} className={ICON_LINK}>
          <Ico.external />
        </a>
      </div>
    )
  return (
    <div className="flex flex-col gap-2 rounded-v2-lg bg-v2-fill p-4 pt-2">
      <div className="flex flex-wrap justify-end gap-x-5 gap-y-1">
        <a
          href={pdf.url}
          download={fileName}
          className={`${linkButton} min-h-11 no-underline hover:underline`}
        >
          {t('sign.download')}
        </a>
        <a
          href={pdf.url}
          target="_blank"
          rel="noreferrer"
          className={`${linkButton} min-h-11 no-underline hover:underline`}
        >
          {t('sign.openTab')}
        </a>
      </div>
      {/* BUG-031: phone browsers cannot show a PDF usably in a frame, so below `sm` it opens in the native viewer. */}
      <p className="m-0 text-v2-base text-v2-ink2 sm:hidden">{t('contractView.mobileHint')}</p>
      <iframe
        src={pdf.url}
        title={title}
        className="box-border hidden h-[75vh] w-full rounded-v2-md border border-v2-line bg-white sm:block"
      />
    </div>
  )
}
