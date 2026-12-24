import { useRef, useState, type ChangeEvent } from 'react'
import { progressApi } from '../../api/progress'
import type { ProjectStatus } from '../../api/types'
import { useAsync } from '../../hooks/useAsync'
import type { TFn } from '../../data/i18n'
import { fileCheck, uploadFailure, type UploadFailure } from '../../data/progressUpload'
import { parseServerDate } from '../../data/serverDate'
import { formatUiDate } from '../../data/utils'
import { ActionDialog, primaryButton, secondaryButton } from '../changeRequests/ActionDialog'
import { DownloadPdfButton } from '../DownloadPdfButton'
import { LoadError } from '../LoadError'
import { Card } from '../shared'
import { ProgressView } from './progress/ProgressView'

interface Props {
  project: { id: string; code?: string | null; status: ProjectStatus }
  onUploaded: () => void
  t: TFn
}

/**
 * Admin side of the Progress tab: upload, replace and download the progress JSON (US-62), then the
 * published data as the customer sees it (US-63).
 */
export function AdminProgressUpload({ project, onUploaded, t }: Props) {
  const { data, loading, error, refetch } = useAsync(
    // `useAsync` reads `data: null` as a failure; "nothing uploaded" is not one.
    () => progressApi.get(project.id).then((r) => ({ ...r, data: { progress: r.data ?? null } })),
    [project.id],
  )
  const input = useRef<HTMLInputElement>(null)
  const inFlight = useRef(false)
  const [pending, setPending] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<UploadFailure | null>(null)
  const [done, setDone] = useState(false)

  const progress = data?.progress ?? null
  const cancelled = project.status === 'CANCELLED'
  const paused = project.status === 'PAUSED'
  const readOnly = cancelled || paused

  async function upload(file: File) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    try {
      await progressApi.upload(project.id, file)
      setDone(true)
      refetch()
      onUploaded()
    } catch (err) {
      setFailure(uploadFailure(err, t))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  function choose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Cleared so the same (corrected) file can be chosen again.
    e.target.value = ''
    if (!file) return
    setDone(false)
    const problem = fileCheck(file, t)
    setFailure(problem)
    if (problem) return
    if (progress) setPending(file)
    else void upload(file)
  }

  if (error) {
    return (
      <Card pad={24}>
        <LoadError t={t} message={t('progressUpload.loadError')} onRetry={refetch} />
      </Card>
    )
  }
  if (loading && !data) {
    return (
      <Card pad={24}>
        <div role="status" className="text-center text-[13px] text-(--app-ink3)">
          {t('common.loading')}
        </div>
      </Card>
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card pad={24}>
        <div className="flex flex-col gap-3">
          <h2 className="m-0 text-[14px] font-semibold text-(--app-ink)">
            {t('progressUpload.title')}
          </h2>
          <p className="m-0 text-[13px] text-(--app-ink2)">
            {progress
              ? t('progressUpload.updated', {
                  date: formatUiDate(parseServerDate(progress.uploadedAt), t),
                })
              : t('progressUpload.empty')}
          </p>
          {cancelled && (
            <p role="note" className="m-0 text-[13px] text-(--app-ink2)">
              {t('progressUpload.cancelled')}
            </p>
          )}
          {paused && (
            <p role="note" className="m-0 text-[13px] text-(--app-ink2)">
              {t('pause.progressNote')}
            </p>
          )}
          <div className="flex flex-wrap items-start gap-2">
            {!readOnly && (
              <>
                <input
                  ref={input}
                  type="file"
                  accept=".json,application/json"
                  aria-label={t('progressUpload.choose')}
                  className="sr-only"
                  tabIndex={-1}
                  onChange={choose}
                />
                <button
                  type="button"
                  className={primaryButton}
                  disabled={busy}
                  aria-busy={busy}
                  onClick={() => input.current?.click()}
                >
                  {busy ? t('progressUpload.uploading') : t('progressUpload.choose')}
                </button>
              </>
            )}
            {progress && (
              <DownloadPdfButton
                load={() => progressApi.exportCurrent(project.id)}
                fallbackName={`${project.code ?? 'project'}-progress.json`}
                mimeType="application/json"
                label={t('progressUpload.current')}
                loadingLabel={t('progressUpload.downloading')}
                errorText={() => t('progressUpload.downloadError')}
              />
            )}
            <DownloadPdfButton
              load={progressApi.sample}
              fallbackName="progress-sample.json"
              mimeType="application/json"
              label={t('progressUpload.sample')}
              loadingLabel={t('progressUpload.downloading')}
              errorText={() => t('progressUpload.downloadError')}
            />
          </div>
          {!readOnly && (
            <p className="m-0 text-[12px] text-(--app-ink3)">{t('progressUpload.hint')}</p>
          )}
          {done && (
            <div role="status" className="text-[13px] font-semibold text-(--app-ink)">
              {t('progressUpload.success')}
            </div>
          )}
          {failure && (
            <div role="alert" className="text-[13px] text-red-600">
              <div>{failure.text}</div>
              {failure.errors.length > 0 && (
                <ul className="mt-2 mb-0 max-h-64 overflow-y-auto pl-4">
                  {failure.errors.map((entry, i) => (
                    <li key={i} className="wrap-anywhere">
                      <code className="font-mono">
                        {entry.path === '$' ? t('progressUpload.wholeFile') : entry.path}
                      </code>
                      : {entry.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        {pending && (
          <ActionDialog title={t('progressUpload.replaceTitle')} onDismiss={() => setPending(null)}>
            <p className="m-0 text-left text-[13.5px] wrap-anywhere text-(--app-ink2)">
              {t('progressUpload.replaceBody', { file: pending.name })}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={secondaryButton} onClick={() => setPending(null)}>
                {t('progressUpload.cancel')}
              </button>
              <button
                type="button"
                className={primaryButton}
                onClick={() => {
                  setPending(null)
                  void upload(pending)
                }}
              >
                {t('progressUpload.replace')}
              </button>
            </div>
          </ActionDialog>
        )}
      </Card>
      {progress && (
        <ProgressView progress={progress} base={`/admin/projects/${project.id}`} t={t} />
      )}
    </div>
  )
}
