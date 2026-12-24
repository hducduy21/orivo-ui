import type { ProjectSummaryResponse } from '../api/types'
import { continuousValue } from '../data/continuous'
import type { TFn } from '../data/i18n'

interface Props {
  project: ProjectSummaryResponse
  /** Shown until the first rate. */
  pending: string
  t: TFn
}

/** Price cell of a continuous project: rate per point, billed and unpaid amounts (US-141). */
export function ContinuousValue({ project, pending, t }: Props) {
  const { rate, billed, outstanding } = continuousValue(project, t)
  return (
    <span className="inline-flex flex-col items-end">
      <span>{rate ?? pending}</span>
      {billed && <span className="text-[12px] font-normal opacity-75">{billed}</span>}
      {outstanding && <span className="text-[12px] font-normal opacity-75">{outstanding}</span>}
    </span>
  )
}
