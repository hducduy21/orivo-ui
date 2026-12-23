import { useState } from 'react'
import type { ApiResult, ChangeRequestDetail } from '../../api/types'
import type { TFn } from '../../data/i18n'

export interface CrActionProps {
  cr: ChangeRequestDetail
  t: TFn
  /** True while the CR is being loaded again: no action on values that may be replaced. */
  reloading: boolean
  onStart: () => void
  onUpdated: (cr: ChangeRequestDetail) => void
  onError: (err: unknown) => void
  /** Loads the CR again without an error message. */
  onReload?: () => void
}

/** Pending state of one CR mutation; resolves to whether it succeeded. */
export function useCrAction({ onStart, onUpdated, onError }: CrActionProps) {
  const [busy, setBusy] = useState(false)

  async function run(call: () => Promise<ApiResult<ChangeRequestDetail>>): Promise<boolean> {
    setBusy(true)
    onStart()
    try {
      const { data } = await call()
      if (data) onUpdated(data)
      return true
    } catch (err) {
      onError(err)
      return false
    } finally {
      setBusy(false)
    }
  }

  return { busy, run }
}
