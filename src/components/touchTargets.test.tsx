import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { makeT } from '../data/i18n'
import { DownloadPdfButton } from './DownloadPdfButton'
import { PdfViewer } from './PdfViewer'
import { SigningForm } from './SigningForm'
import { SignaturePad } from './SignaturePad'

afterEach(cleanup)
const t = makeT('en')

// jsdom has no layout, so the 44 px minimum (BUG-121) is asserted on the class.
describe('touch targets (BUG-121)', () => {
  it('download button is at least 44 px high', () => {
    render(
      <DownloadPdfButton
        load={() => Promise.reject(new Error('x'))}
        fallbackName="a.pdf"
        label="Get"
        loadingLabel="..."
        errorText={() => 'e'}
      />,
    )
    expect(screen.getByRole('button', { name: 'Get' }).className).toContain('min-h-11')
  })

  it('mobile PDF download link is at least 44 px high', () => {
    render(<PdfViewer
        pdf={{ status: 'ready', url: 'blob:x' } as never}
        onRetry={() => {}}
        fileName="a.pdf"
        title="doc"
        notFound="nf"
        error="err"
        t={t}
      />)
    expect(screen.getByText(t('contractView.download')).className).toContain('min-h-11')
  })

  // The height comes from v2.css (.v2-input), so assert both the class and the rule (BUG-154).
  it('place-of-signing input is at least 44 px high', () => {
    render(
      <SigningForm
        ready
        title="T"
        agreeLabel="Agree"
        t={t}
        onRequestCode={() => Promise.reject(new Error('x'))}
        onRequestRefused={() => false}
        onReload={() => {}}
        onSubmit={async () => ({ ok: true })}
      />,
    )
    const input = screen.getByLabelText(`${t('contractView.sign.place')} *`)
    expect(input.className).toContain('v2-input')
    const css = Object.values(
      import.meta.glob('./ui/v2.css', { query: '?raw', import: 'default', eager: true }),
    )[0] as string
    const height = /\.v2 \.v2-input \{[^}]*min-height:\s*(\d+)px/.exec(css)?.[1]
    expect(Number(height)).toBeGreaterThanOrEqual(44)
  })

  it('clear-signature button is at least 44 px high', () => {
    render(<SignaturePad t={t} disabled={false} empty={false} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: t('contractView.sign.clear') }).className).toContain('min-h-11')
  })
})
