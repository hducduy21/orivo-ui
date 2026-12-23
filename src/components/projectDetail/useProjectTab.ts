import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { ProjectStep } from '../../api/types'
import { defaultTabFor, isProjectTab, type ProjectTab } from './tabs'

interface Options {
  /** `/app/projects/{id}` or `/admin/projects/{id}`. */
  base: string
  /** Undefined until the project is loaded. */
  step: ProjectStep | undefined
  /** Set on the `.../change-requests/:crId` route. */
  crId: string | undefined
  /** Tabs that do not exist for this project; asking for one opens the default tab. */
  hidden?: readonly ProjectTab[]
}

/**
 * The open tab of a project, kept in `?tab=`. A missing or unknown value is replaced once by the
 * step's default, so a later change of step does not move the reader to another tab.
 */
export function useProjectTab({ base, step, crId: routeCrId, hidden }: Options) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const requested = params.get('tab')
  const noCr = !!hidden?.includes('change-requests')
  const crId = noCr ? undefined : routeCrId
  const valid = isProjectTab(requested) && !hidden?.includes(requested)
  const fallback = step ? defaultTabFor(step) : 'info'
  const tab: ProjectTab = crId ? 'change-requests' : valid ? requested : fallback

  // The CR left open when another tab was chosen: it stays mounted and is reopened with its tab.
  const [lastCr, setLastCr] = useState(crId)
  if (crId && crId !== lastCr) setLastCr(crId)
  if (!crId && lastCr && requested === 'change-requests') setLastCr(undefined)
  const openCrId = crId ?? (requested === 'change-requests' ? undefined : lastCr)

  useEffect(() => {
    if (crId || !step || valid) return
    const next = new URLSearchParams(params)
    next.set('tab', fallback)
    navigate(`${base}?${next}`, { replace: true })
  }, [base, crId, step, valid, fallback, params, navigate])

  const select = useCallback(
    (next: ProjectTab) => {
      if (next === tab) return
      navigate(
        next === 'change-requests' && openCrId
          ? `${base}/change-requests/${openCrId}`
          : `${base}?tab=${next}`,
      )
    },
    [base, tab, openCrId, navigate],
  )

  return { tab, select, openCrId }
}
