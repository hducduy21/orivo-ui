import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { changeRequestsApi } from '../../api/changeRequests'
import {
  CR_DESCRIPTION_MAX,
  CR_FILE_ACCEPT,
  CR_TITLE_MAX,
  splitPickedFiles,
  changeRequestSubmitErrors,
  textLength,
  validateChangeRequestText,
  type ChangeRequestSubmitErrors,
  type RejectedFile,
} from '../../data/changeRequest'
import type { TFn } from '../../data/i18n'
import { Button, Card, Input, Textarea } from '../ui'

interface Props {
  projectId: string
  t: TFn
  onCreated: (crId: string) => void
  onCancel: () => void
}

/** Customer form for a new change request (UI v2). Limits and server errors are shown inline. */
export function ChangeRequestForm({ projectId, t, onCreated, onCancel }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<ChangeRequestSubmitErrors>({})
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  // Files refused by a pick, listed per file; the valid ones of the same pick are kept (BUG-118).
  const [rejected, setRejected] = useState<RejectedFile[]>([])
  const inFlight = useRef(false)
  const filesInput = useRef<HTMLInputElement>(null)
  const filesError = errors.files

  function addFiles(list: FileList | null) {
    if (!list?.length) return
    const incoming = Array.from(list)
    const { accepted, rejected: refused } = splitPickedFiles(files, incoming, t)
    if (accepted.length) setFiles([...files, ...accepted])
    setRejected(refused)
    setErrors((prev) => ({ ...prev, files: undefined }))
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (!busy) addFiles(event.dataTransfer.files)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current) return
    const invalid = validateChangeRequestText(title, description, t)
    setErrors(invalid)
    if (invalid.title || invalid.description) return
    inFlight.current = true
    setBusy(true)
    try {
      const result = await changeRequestsApi.create(projectId, {
        title: title.trim(),
        description: description.trim(),
        files,
      })
      if (result.success && result.data) onCreated(result.data.id)
      else setErrors({ form: t('cr.errors.generic') })
    } catch (err) {
      setErrors(changeRequestSubmitErrors(err, t))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <Card className="min-w-0 flex-[999_1_480px] p-[30px_clamp(18px,3vw,34px)] compact:flex-[1_1_100%] compact:p-[22px_18px]">
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-[22px]">
        <Input
          id="cr-title"
          label={`${t('cr.form.title')} *`}
          required
          value={title}
          placeholder={t('changeRequest.titlePh')}
          hint={`${t('changeRequest.titleHint')} · ${textLength(title)}/${CR_TITLE_MAX}`}
          error={errors.title}
          onChange={(e) => {
            setTitle(e.target.value)
            setErrors((prev) => ({ ...prev, title: undefined }))
          }}
        />
        <Textarea
          id="cr-description"
          label={`${t('cr.form.description')} *`}
          required
          rows={9}
          value={description}
          placeholder={t('changeRequest.descriptionPh')}
          hint={`${t('changeRequest.descriptionHint')} · ${textLength(description)}/${CR_DESCRIPTION_MAX}`}
          error={errors.description}
          onChange={(e) => {
            setDescription(e.target.value)
            setErrors((prev) => ({ ...prev, description: undefined }))
          }}
        />
        <div className="v2-field">
          <span className="v2-label">{t('cr.form.files')}</span>
          <label
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-v2-lg border-[1.5px] border-dashed px-4 py-6 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-v2-blue-solid ${
              dragging ? 'border-v2-blue-solid bg-v2-blue-bg' : 'border-v2-line2'
            } ${busy ? 'cursor-default opacity-60' : ''}`}
          >
            <input
              id="cr-files"
              ref={filesInput}
              type="file"
              multiple
              accept={CR_FILE_ACCEPT}
              disabled={busy}
              aria-label={t('cr.form.files')}
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
              aria-invalid={filesError ? true : undefined}
              aria-describedby={filesError ? 'cr-files-hint cr-files-error' : 'cr-files-hint'}
              className="sr-only"
            />
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-[22px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
            >
              <path d="M12 16V4m0 0-4 4m4-4 4 4M5 20h14" />
            </svg>
            <b className="font-semibold">{t('changeRequest.dropTitle')}</b>
            <span id="cr-files-hint" className="text-v2-sm text-v2-ink3">
              {t('cr.form.filesHint')}
            </span>
          </label>
          {filesError && (
            <div id="cr-files-error" role="alert" className="v2-error">
              {filesError}
            </div>
          )}
          {rejected.length > 0 && (
            <div role="alert" className="flex flex-col gap-1 text-v2-sm text-v2-ink2">
              <span>{t('cr.form.pickRejected')}</span>
              <ul className="m-0 list-disc pl-5">
                {rejected.map((r, i) => (
                  <li key={`${i}-${r.name}`} className="wrap-anywhere">
                    <b className="font-semibold">{r.name}</b>: {r.message}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={busy}
                onClick={() => setRejected([])}
                className="min-h-11 cursor-pointer self-start border-none bg-transparent p-0 font-[inherit] text-v2-sm font-semibold text-v2-blue"
              >
                {t('cr.form.dismissPick')}
              </button>
            </div>
          )}
          {files.length > 0 && (
            <ul className="m-0 mt-1 flex list-none flex-col gap-1.5 p-0">
              {files.map((file, index) => (
                <li
                  key={`${index}-${file.name}`}
                  className="flex items-center justify-between gap-3 rounded-v2-sm border border-v2-line px-3 py-1.5 text-v2-sm text-v2-ink"
                >
                  <span className="min-w-0 wrap-anywhere">{file.name}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setFiles(files.filter((_, i) => i !== index))
                      setErrors((prev) => ({ ...prev, files: undefined }))
                    }}
                    aria-label={t('cr.form.removeFile', { name: file.name })}
                    className="min-h-[44px] cursor-pointer border-none bg-transparent px-1 font-[inherit] text-v2-sm font-semibold text-v2-blue"
                  >
                    {t('cr.form.remove')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {errors.form && (
          <div role="alert" className="v2-error">
            {errors.form}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2.5">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            {t('cr.form.cancel')}
          </Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? t('cr.form.submitting') : t('cr.form.submit')}
          </Button>
        </div>
      </form>
    </Card>
  )
}
