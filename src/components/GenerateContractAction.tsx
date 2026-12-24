import { useState } from 'react'
import axios from 'axios'
import { adminApi } from '../api/admin'
import type { ProjectDetailResponse } from '../api/types'
import type { TFn } from '../data/i18n'
import { canGenerateContract, isLegacyContract } from '../data/projectStep'

/** The wire carries only the error message, not the code, so known codes are matched by message. */
const ERROR_KEYS: Record<string, string> = {
  "This action is not allowed at the project's current step": 'errorInvalidStep',
  'The project is not active': 'errorNotActive',
  'Failed to generate the contract': 'errorGeneration',
  'The contract template (reports/contract.jrxml) is missing': 'errorTemplate',
}

function errorText(message: string | undefined, t: TFn): string {
  if (message === 'The project is paused') return t('pause.errorPaused')
  const key = message ? ERROR_KEYS[message] : undefined
  if (key) return t(`admin.projectDetail.contract.${key}`)
  return message || t('admin.projectDetail.contract.failed')
}

interface Props {
  project: ProjectDetailResponse
  t: TFn
  /** Called after every attempt so the caller can refetch; a failure may mean the step is stale. */
  onSettled: () => void
}

/** Admin action that generates (or retries) the contract PDF. */
export function GenerateContractAction({ project, t, onSettled }: Props) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const visible = canGenerateContract(project)

  // The outcome stays on screen after the refetch has moved the project past the retryable steps.
  if (!visible && !result) return null

  async function generate() {
    setBusy(true)
    setResult(null)
    // A legacy regeneration keeps the step and sends no notification; read before the refetch.
    const successKey = isLegacyContract(project) ? 'successRegenerated' : 'success'
    try {
      const response = await adminApi.generateContract(project.id)
      setResult(
        response.success
          ? { ok: true, text: t(`admin.projectDetail.contract.${successKey}`) }
          : { ok: false, text: errorText(response.message, t) },
      )
    } catch (err) {
      const message = axios.isAxiosError<{ message?: string }>(err)
        ? err.response?.data?.message
        : undefined
      setResult({ ok: false, text: errorText(message, t) })
    } finally {
      setBusy(false)
      onSettled()
    }
  }

  const label =
    project.step === 'CONFIRM_CONTRACT_GENERATING'
      ? t('admin.projectDetail.contract.retry')
      : t('admin.projectDetail.contract.generate')

  return (
    <div>
      <div className="mb-1.5 text-[11.5px] font-semibold tracking-wider text-(--app-ink2) uppercase">
        {t('admin.projectDetail.contract.title')}
      </div>
      {visible && (
        <button
          type="button"
          onClick={generate}
          disabled={busy}
          aria-busy={busy}
          className="cursor-pointer rounded-[7px] bg-(--blue-600) px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:cursor-default disabled:opacity-60"
        >
          {busy ? t('admin.projectDetail.contract.generating') : label}
        </button>
      )}
      {result && (
        <div
          role={result.ok ? 'status' : 'alert'}
          className={`mt-2 text-[12.5px] ${result.ok ? 'text-emerald-600' : 'text-red-600'}`}
        >
          {result.text}
        </div>
      )}
    </div>
  )
}
